import { dateInput, timeInput } from "../services/planning/myDay.js";

/** The members with `role`, in family order. */
export function withRole(members, roles, role) {
  return members.filter((member) => roles[member.id] === role);
}

export const ROLE_AVATAR_VARIANT = { responsible: undefined, attending: "outlined", none: "dashed" };

/**
 * The item dialog's fields when it opens, from `item` (null when adding). `taskDate`, `time` and
 * `ends` are optional: null when removed, "" when shown but empty. A new item starts as
 * `newItemValues.kind` and, with `newItemValues.date`, on that day both as an event and as a task
 * (without a time). They're ignored when there is an `item`.
 */
export function initialItemFields(item, newItemValues = {}) {
  // Only a new item starts from newItemValues.
  const start = item ? {} : newItemValues;
  // Keep the task's optional deadline separate from the event's default date.
  const isDatedTask = item?.kind === "task" && Boolean(item.dueAt);
  const isTimedEvent = item?.kind === "event" && !item.allDay;
  let ends = "13:30";
  if (isTimedEvent) ends = item.endsAt ? timeInput(item.endsAt) : null;
  let taskDate = start.date ? dateInput(start.date) : null;
  if (isDatedTask) taskDate = dateInput(item.dueAt);
  return {
    kind: item?.kind ?? start.kind ?? "task",
    title: item?.title ?? "",
    date: dateInput(item?.startsAt ?? start.date),
    taskDate,
    time: isDatedTask ? timeInput(item.dueAt) : null,
    // Real values let native time inputs keep the minutes when only the hour is changed.
    starts: isTimedEvent ? timeInput(item.startsAt) : "12:30",
    ends,
    allDay: item?.allDay ?? false,
    important: item?.manuallyUrgent ?? false,
    visibility: item?.visibility ?? "everyone",
  };
}

/** Can an end time follow `starts` ("HH:MM") on the same day? */
export function canAddEndTime(starts) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(starts) && starts !== "23:59";
}

/** The end time to suggest after `starts` ("HH:MM"). */
export function endTimeAfter(starts) {
  const [hours, minutes] = starts.split(":").map(Number);
  // Suggest one hour later, staying within the single date this form supports.
  const endMinutes = Math.min(hours * 60 + minutes + 60, 1439);
  const endHours = String(Math.floor(endMinutes / 60)).padStart(2, "0");
  const endMins = String(endMinutes % 60).padStart(2, "0");
  return `${endHours}:${endMins}`;
}

/**
 * The first thing to fix before the item dialog can save, or "". `badInput` says which fields hold
 * a half-typed date or time: those read as "", so only the fields themselves know.
 */
export function checkItemForm({ kind, taskDate, time, ends, allDay, keptTimes }, badInput) {
  if (kind === "task") {
    if (taskDate !== null && (!taskDate || badInput.date)) {
      return "Enter a date, or choose Remove date.";
    }
    if (taskDate !== null && time !== null && (!time || badInput.time)) {
      return "Enter a deadline time, or choose Remove time.";
    }
    return "";
  }
  if (!allDay && !keptTimes && ends === "") {
    return "Enter an end time, or choose Remove end time.";
  }
  if (badInput.date || badInput.starts || badInput.ends) {
    return "Enter a valid date and time.";
  }
  return "";
}

/** The item dialog's fields as readItemForm (services/planning/myDay.js) takes them. */
export function itemFormInput({
  kind, title, date, taskDate, time, starts, ends, allDay, important, roles, keptTimes, visibility,
}) {
  const isTask = kind === "task";
  return {
    kind, title,
    date: isTask ? taskDate ?? "" : date,
    time: isTask && taskDate !== null ? time ?? "" : "",
    starts, ends: ends ?? "", allDay, important, roles, keptTimes, visibility,
  };
}
