import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import {
  buildDayTimeline,
  buildMemberCalendars,
  calendarEventEnd,
  formatCalendarEventTime,
  isOnDate,
  layoutDayEvents,
} from "../src/services/planning/calendar.js";

const at = (hour, minute = 0, day = 26) =>
  new Date(2026, 10, day, hour, minute);
const selectedDate = at(12);
const event = (id, start, end = null, extra = {}) => ({
  id,
  title: id,
  start: start.toISOString(),
  end: end?.toISOString() ?? null,
  allDay: false,
  ...extra,
});
const placements = (events) =>
  layoutDayEvents(events, selectedDate).map(
    ({ event: placed, ...position }) => ({ id: placed.id, ...position }),
  );

test("all-day labels show the covered dates and exclude a midnight end date", () => {
  assert.equal(
    formatCalendarEventTime(event("single-day", at(0), at(0, 0, 27), { allDay: true })),
    "All day · 26 Nov 2026",
  );
  assert.equal(
    formatCalendarEventTime(event("several-days", at(0), at(0, 0, 29), { allDay: true })),
    "All day · 26 Nov 2026 – 28 Nov 2026",
  );
  assert.equal(
    formatCalendarEventTime(event("no-end", at(0), null, { allDay: true })),
    "All day · 26 Nov 2026",
  );
});

test("timed labels show both full dates, including overnight events and the default end", () => {
  assert.match(
    formatCalendarEventTime(event("overnight", at(23, 30, 25), at(0, 30))),
    /25 Nov 2026.*23:30.* – .*26 Nov 2026.*00:30/,
  );
  assert.match(
    formatCalendarEventTime(event("no-end", at(9, 45))),
    /26 Nov 2026.*09:45.* – .*26 Nov 2026.*10:15/,
  );
});

test("calendar date selection includes midnight tasks and overlapping events, with exclusive ends", () => {
  assert.equal(isOnDate({ kind: "task", dueAt: at(0) }, selectedDate), true);
  assert.equal(isOnDate({ kind: "task", dueAt: at(0, 0, 27) }, selectedDate), false);
  assert.equal(isOnDate({ kind: "task", dueAt: null }, selectedDate), false);

  const onDate = (start, end) => isOnDate({ kind: "event", startsAt: start, endsAt: end }, selectedDate);
  assert.equal(onDate(at(23, 50, 25), null), true);
  assert.equal(onDate(at(23, 0, 25), at(0)), false);
  assert.equal(onDate(at(20, 0, 25), at(4, 0, 27)), true);
  assert.equal(onDate(at(0, 0, 27), at(1, 0, 27)), false);
  assert.equal(onDate(null, null), false);
});

test("member calendars share assigned events once per member, preserving order and empty columns", () => {
  const members = Object.freeze([
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
    { id: "child", name: "Child" },
  ]);
  const item = (id, startsAt, endsAt = null, allDay = false) =>
    Object.freeze({ id, title: id, kind: "event", startsAt, endsAt, allDay });
  const items = Object.freeze([
    item("later", at(10)),
    item("overnight", at(23, 50, 25)),
    item("all-day", at(0), at(0, 0, 27), true),
    item("tomorrow", at(9, 0, 27)),
    item("unassigned", at(11)),
    { id: "task", kind: "task", dueAt: at(9) },
  ]);
  const assignments = Object.freeze([
    { item: "later", member: "alice", role: "responsible" },
    { item: "later", member: "alice", role: "attending" },
    { item: "later", member: "bob", role: "attending" },
    { item: "overnight", member: "alice", role: "attending" },
    { item: "all-day", member: "alice", role: "attending" },
    { item: "tomorrow", member: "alice", role: "attending" },
    { item: "task", member: "alice", role: "responsible" },
    { item: "unassigned", member: "unknown", role: "attending" },
  ]);

  const calendars = buildMemberCalendars({ items, members, assignments }, selectedDate);
  assert.deepEqual(calendars.map(({ member, events }) => [member.id, events.map(({ id }) => id)]), [
    ["alice", ["overnight", "all-day", "later"]],
    ["bob", ["later"]],
    ["child", []],
  ]);
  assert.deepEqual(calendars[1].events[0], {
    id: "later", title: "later", start: at(10).toISOString(), end: at(10, 30).toISOString(), allDay: false,
  });
  assert.equal(calendars[0].events[1].allDay, true);
  assert.equal(calendars[0].member, members[0]);
  assert.deepEqual(buildMemberCalendars({ items: [], members, assignments: [] }, selectedDate),
    members.map((member) => ({ member, events: [] })));
  assert.deepEqual(buildMemberCalendars({ items, members: [], assignments }, selectedDate), []);
});

test("day timelines cover the local day and preserve the selected date", () => {
  const originalDate = selectedDate.getTime();
  const { hours, dayDurationMinutes, morningMinutes } = buildDayTimeline(selectedDate);

  assert.equal(dayDurationMinutes, 1440);
  assert.equal(morningMinutes, 480);
  assert.equal(hours.length, 24);
  assert.equal(hours[0].date.getTime(), at(0).getTime());
  assert.equal(hours[0].topMinutes, 0);
  assert.equal(hours.at(-1).date.getTime(), at(23).getTime());
  assert.equal(hours.at(-1).topMinutes, 1380);
  assert.equal(selectedDate.getTime(), originalDate);
});

test("timed events use start and duration, and adjacent events get the full width", () => {
  assert.deepEqual(
    placements([event("later", at(10), at(11)), event("first", at(9), at(10))]),
    [
      {
        id: "first",
        topMinutes: 540,
        durationMinutes: 60,
        lane: 0,
        laneCount: 1,
      },
      {
        id: "later",
        topMinutes: 600,
        durationMinutes: 60,
        lane: 0,
        laneCount: 1,
      },
    ],
  );
});

test("missing ends get 30 minutes before clipping to either side of midnight", () => {
  assert.equal(
    calendarEventEnd(at(9, 45), null).getTime(),
    at(10, 15).getTime(),
  );
  assert.deepEqual(
    placements([
      event("incoming", at(23, 50, 25)),
      event("outgoing", at(23, 50)),
    ]),
    [
      {
        id: "incoming",
        topMinutes: 0,
        durationMinutes: 20,
        lane: 0,
        laneCount: 1,
      },
      {
        id: "outgoing",
        topMinutes: 1430,
        durationMinutes: 10,
        lane: 0,
        laneCount: 1,
      },
    ],
  );
});

test("events spanning the selected day are clipped to its boundaries", () => {
  assert.deepEqual(
    placements([event("spanning", at(20, 0, 25), at(4, 0, 27))]),
    [
      {
        id: "spanning",
        topMinutes: 0,
        durationMinutes: 1440,
        lane: 0,
        laneCount: 1,
      },
    ],
  );
});

test("all-day, outside, invalid and non-positive intervals do not enter the timed layout", () => {
  assert.deepEqual(
    placements([
      event("all-day", at(0), null, { allDay: true }),
      event("before", at(22, 0, 25), at(0)),
      event("after", at(0, 0, 27), at(1, 0, 27)),
      event("empty", at(9), at(9)),
      event("reversed", at(10), at(9)),
      { id: "invalid-start", start: "invalid" },
      { id: "invalid-end", start: at(9), end: "invalid" },
      { id: "missing-start", start: null },
    ]),
    [],
  );
  assert.deepEqual(placements([]), []);
});

test("nested overlaps reuse free lanes and a later group gets the full width", () => {
  assert.deepEqual(
    placements([
      event("long", at(9), at(12)),
      event("short", at(9), at(10)),
      event("reuse", at(10), at(11)),
      event("later", at(12), at(13)),
    ]),
    [
      {
        id: "long",
        topMinutes: 540,
        durationMinutes: 180,
        lane: 0,
        laneCount: 2,
      },
      {
        id: "short",
        topMinutes: 540,
        durationMinutes: 60,
        lane: 1,
        laneCount: 2,
      },
      {
        id: "reuse",
        topMinutes: 600,
        durationMinutes: 60,
        lane: 1,
        laneCount: 2,
      },
      {
        id: "later",
        topMinutes: 720,
        durationMinutes: 60,
        lane: 0,
        laneCount: 1,
      },
    ],
  );
});

test("chained overlaps share one lane count even when the first and last only touch", () => {
  assert.deepEqual(
    placements([
      event("a", at(9), at(10)),
      event("b", at(9, 30), at(10, 30)),
      event("c", at(10), at(11)),
    ]).map(({ id, lane, laneCount }) => [id, lane, laneCount]),
    [
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 0, 2],
    ],
  );
});

test("simultaneous events use separate lanes with a stable order", () => {
  const events = ["c", "a", "b"].map((id) => event(id, at(9), at(10)));
  assert.deepEqual(
    placements(events).map(({ id, lane, laneCount }) => [id, lane, laneCount]),
    [
      ["a", 0, 3],
      ["b", 1, 3],
      ["c", 2, 3],
    ],
  );
  assert.deepEqual(placements(events), placements([...events].reverse()));
});

test("layout and end-time fallback preserve the original data and selected date", () => {
  const start = at(9);
  const end = at(10);
  const originalDate = selectedDate.getTime();
  const source = Object.freeze({ id: "source", title: "Source", start, end });
  const events = Object.freeze([source]);
  const result = layoutDayEvents(events, selectedDate);
  assert.equal(result[0].event, source);
  assert.equal(start.getTime(), at(9).getTime());
  assert.equal(end.getTime(), at(10).getTime());
  assert.equal(selectedDate.getTime(), originalDate);
  assert.equal(calendarEventEnd(start, end).getTime(), end.getTime());
  assert.notEqual(calendarEventEnd(start, end), end);
});

test("Copenhagen daylight-saving days and repeated clock times use elapsed minutes", () => {
  const helperUrl = new URL("../src/services/planning/calendar.js", import.meta.url)
    .href;
  // Run in a separate timezone-specific process so the test also works on UTC machines.
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import assert from 'node:assert/strict';
    import { buildDayTimeline, layoutDayEvents } from ${JSON.stringify(helperUrl)};
    for (const [month, day, minutes, morningMinutes] of [[2, 29, 1380, 420], [9, 25, 1500, 540]]) {
      const selected = new Date(2026, month, day, 12);
      const timeline = buildDayTimeline(selected);
      assert.equal(timeline.dayDurationMinutes, minutes);
      assert.equal(timeline.hours.length, minutes / 60);
      assert.equal(timeline.morningMinutes, morningMinutes);
      assert.deepEqual(
        timeline.hours.filter(({ date }) => date.getHours() === 2).map(({ topMinutes }) => topMinutes),
        month === 2 ? [] : [120, 180],
      );
      const [placed] = layoutDayEvents([{
        id: 'dst', start: new Date(2026, month, day - 1, 20), end: new Date(2026, month, day + 1, 4),
      }], selected);
      assert.equal(placed.topMinutes, 0);
      assert.equal(placed.durationMinutes, minutes);
    }
    const repeated = layoutDayEvents([
      { id: 'first', start: '2026-10-25T02:30:00+02:00', end: '2026-10-25T02:45:00+02:00' },
      { id: 'second', start: '2026-10-25T02:30:00+01:00', end: '2026-10-25T02:45:00+01:00' },
    ], new Date(2026, 9, 25));
    assert.deepEqual(repeated.map(e => [e.topMinutes, e.durationMinutes, e.laneCount]), [[150, 15, 1], [210, 15, 1]]);
  `,
    ],
    { env: { ...process.env, TZ: "Europe/Copenhagen" } },
  );
});
