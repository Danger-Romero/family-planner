const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DEFAULT_DURATION = 30 * MINUTE;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

/** The calendar gives an event without an end time a 30-minute slot. */
export function calendarEventEnd(start, end) {
  return end == null
    ? new Date(new Date(start).getTime() + DEFAULT_DURATION)
    : new Date(end);
}

/** Full event dates and times for the calendar's accessible labels and details panel. */
export function formatCalendarEventTime(event) {
  const start = new Date(event.start);
  const end = calendarEventEnd(event.start, event.end);
  if (event.allDay) {
    // All-day end dates are exclusive; a midnight end belongs to the previous day.
    const lastDay = new Date(Math.max(start.getTime(), end.getTime() - 1));
    const dates =
      start.toDateString() === lastDay.toDateString()
        ? dateFormat.format(start)
        : `${dateFormat.format(start)} – ${dateFormat.format(lastDay)}`;
    return `All day · ${dates}`;
  }
  return `${dateTimeFormat.format(start)} – ${dateTimeFormat.format(end)}`;
}

/** A task due on a local date, or an event overlapping it (exclusive end). */
export function isOnDate(item, date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  if (item.kind === "task") {
    return Boolean(item.dueAt && item.dueAt >= start && item.dueAt < end);
  }
  if (item.kind === "event" && item.startsAt) {
    return item.startsAt < end && calendarEventEnd(item.startsAt, item.endsAt) > start;
  }
  return false;
}

/** FamilyDayCalendar's member columns, built from the same items and people as My Day. */
export function buildMemberCalendars({ items, members, assignments }, selectedDate) {
  const events = items
    .filter((item) => item.kind === "event" && isOnDate(item, selectedDate))
    .sort((first, second) => first.startsAt - second.startsAt)
    .map((item) => {
      const event = {
        id: item.id,
        title: item.title,
        start: item.startsAt.toISOString(),
        end: calendarEventEnd(item.startsAt, item.endsAt).toISOString(),
        allDay: item.allDay,
      };
      if (item.isPrivatePlaceholder) {
        event.isPrivatePlaceholder = true;
        event.memberIds = item.memberIds;
        return event;
      }
      const assignedMembers = assignments.filter((row) => row.item === item.id).map((row) => row.member);
      // An event nobody is involved in goes in its creator's column, so it doesn't disappear.
      if (!assignedMembers.length) event.memberIds = [item.createdBy];
      else if (item.visibility === "onlyMe") event.memberIds = assignedMembers;
      return event;
    });

  return members.map((member) => ({
    member,
    // A member with both roles still sees each event only once.
    events: events.filter((event) => event.memberIds ? event.memberIds.includes(member.id) : assignments.some(
      (assignment) => assignment.item === event.id && assignment.member === member.id,
    )),
  }));
}

/** Hour labels, day duration, and the 08:00 offset, measured in elapsed minutes. */
export function buildDayTimeline(selectedDate) {
  const dayStart = new Date(selectedDate);
  dayStart.setHours(0, 0, 0, 0);

  // Local days can contain 23 or 25 hours when daylight saving time changes.
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const hours = [];
  for (let time = dayStart.getTime(); time < dayEnd.getTime(); time += HOUR) {
    hours.push({
      date: new Date(time),
      topMinutes: (time - dayStart.getTime()) / MINUTE,
    });
  }

  const morning = new Date(dayStart);
  morning.setHours(8, 0, 0, 0);

  return {
    hours,
    dayDurationMinutes: (dayEnd - dayStart) / MINUTE,
    morningMinutes: (morning - dayStart) / MINUTE,
  };
}

/**
 * Lay out one member's timed events on a local day, without changing the input.
 * Events use the calendar's { start, end, allDay } model.
 * Each result contains the original event, topMinutes, durationMinutes, lane and laneCount.
 * A lane is a horizontal column for an event. Overlap groups share a lane count;
 * an event can reuse a lane once its previous event has ended.
 */
export function layoutDayEvents(events, selectedDate) {
  const dayStart = new Date(selectedDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  // 1. Clip events to the day: only the part between its midnights is visible.
  const intervals = [];
  for (const event of events) {
    if (event.allDay || event.start == null) continue;

    const start = new Date(event.start).getTime();
    const end = calendarEventEnd(event.start, event.end).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;

    const clippedStart = Math.max(start, dayStart.getTime());
    const clippedEnd = Math.min(end, dayEnd.getTime());
    if (clippedEnd <= clippedStart) continue;

    intervals.push({ event, start: clippedStart, end: clippedEnd });
  }

  // 2. Sort by start time and group overlaps. Touching events start a new group.
  intervals.sort((first, second) =>
    first.start - second.start || second.end - first.end ||
    String(first.event.id).localeCompare(String(second.event.id)),
  );

  const overlapGroups = [];
  for (const interval of intervals) {
    const currentGroup = overlapGroups.at(-1);
    if (!currentGroup || interval.start >= currentGroup.end) {
      overlapGroups.push({ end: interval.end, intervals: [interval] });
    } else {
      currentGroup.intervals.push(interval);
      currentGroup.end = Math.max(currentGroup.end, interval.end);
    }
  }

  // 3. Assign lanes, reusing a free lane or adding one when every lane is occupied.
  return overlapGroups.flatMap((group) => {
    const laneEndTimes = [];
    const positionedEvents = group.intervals.map(({ event, start, end }) => {
      let lane = laneEndTimes.findIndex((endTime) => endTime <= start);
      if (lane === -1) lane = laneEndTimes.length;
      laneEndTimes[lane] = end;

      return {
        event,
        topMinutes: (start - dayStart.getTime()) / MINUTE,
        durationMinutes: (end - start) / MINUTE,
        lane,
      };
    });

    return positionedEvents.map((position) => ({ ...position, laneCount: laneEndTimes.length }));
  });
}
