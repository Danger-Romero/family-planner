import assert from "node:assert/strict";
import test from "node:test";
import { readItemForm } from "../src/services/planning/today.js";
import {
  canAddEndTime, checkItemForm, endTimeAfter, initialItemFields, itemFormInput, withRole,
} from "../src/utilities/itemForm.js";

/** Compares only the keys `expected` has. */
function assertFields(actual, expected) {
  const picked = Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key]]));
  assert.deepEqual(picked, expected);
}

test("withRole gives the members with one role, in family order", () => {
  const members = [{ id: "t", name: "Theo" }, { id: "a", name: "Anna" }, { id: "e", name: "Ella" }];
  const roles = { t: "attending", a: "responsible", e: "attending" };
  assert.deepEqual(withRole(members, roles, "attending").map((member) => member.id), ["t", "e"]);
  assert.deepEqual(withRole(members, roles, "responsible").map((member) => member.id), ["a"]);
  assert.deepEqual(withRole(members, {}, "attending"), []);
});

test("initialItemFields starts every field as the dialog does today", () => {
  assert.deepEqual(initialItemFields(null), {
    kind: "task", title: "", date: "", taskDate: null, time: null,
    starts: "12:30", ends: "13:30", allDay: false, important: false, visibility: "everyone",
  });
  const due = new Date(2026, 11, 7, 15, 0);
  assertFields(
    initialItemFields({ kind: "task", title: "Rent", dueAt: due, manuallyUrgent: true, visibility: "onlyMe" }),
    { taskDate: "2026-12-07", time: "15:00", important: true, visibility: "onlyMe" },
  );
  assertFields(initialItemFields({ kind: "task", title: "Plants", dueAt: null }), { taskDate: null, time: null });
  const start = new Date(2026, 11, 7, 9, 0);
  const end = new Date(2026, 11, 7, 10, 30);
  assertFields(
    initialItemFields({ kind: "event", startsAt: start, endsAt: end, allDay: false }),
    { date: "2026-12-07", starts: "09:00", ends: "10:30" },
  );
  assert.equal(initialItemFields({ kind: "event", startsAt: start, endsAt: null, allDay: false }).ends, null);
  assertFields(
    initialItemFields({ kind: "event", startsAt: start, endsAt: null, allDay: true }),
    { starts: "12:30", ends: "13:30", allDay: true },
  );
});

test("an end time can be added after a whole start time before 23:59, and suggests an hour later", () => {
  for (const ok of ["00:00", "12:30", "23:58"]) assert.equal(canAddEndTime(ok), true, ok);
  for (const no of ["23:59", "", "9:30", "24:00", "12:60"]) assert.equal(canAddEndTime(no), false, no);
  assert.equal(endTimeAfter("12:30"), "13:30");
  assert.equal(endTimeAfter("00:05"), "01:05");
  assert.equal(endTimeAfter("22:59"), "23:59");
  assert.equal(endTimeAfter("23:30"), "23:59");
});

test("checkItemForm gives today's messages, in today's order", () => {
  const none = { date: false, time: false, starts: false, ends: false };
  const task = { kind: "task", taskDate: null, time: null, ends: null, allDay: false, keptTimes: null };
  const event = { kind: "event", taskDate: null, time: null, ends: "13:30", allDay: false, keptTimes: null };
  assert.equal(checkItemForm(task, none), "");
  assert.equal(checkItemForm({ ...task, taskDate: "" }, none), "Enter a date, or choose Remove date.");
  assert.equal(
    checkItemForm({ ...task, taskDate: "2026-12-07" }, { ...none, date: true }),
    "Enter a date, or choose Remove date.",
  );
  assert.equal(
    checkItemForm({ ...task, taskDate: "2026-12-07", time: "" }, none),
    "Enter a deadline time, or choose Remove time.",
  );
  assert.equal(
    checkItemForm({ ...task, taskDate: "2026-12-07", time: "15:00" }, { ...none, time: true }),
    "Enter a deadline time, or choose Remove time.",
  );
  assert.equal(checkItemForm({ ...task, taskDate: "2026-12-07", time: "15:00" }, none), "");
  assert.equal(checkItemForm(event, none), "");
  assert.equal(checkItemForm({ ...event, ends: null }, none), "");
  assert.equal(checkItemForm({ ...event, ends: "" }, none), "Enter an end time, or choose Remove end time.");
  assert.equal(
    checkItemForm({ ...event, ends: "" }, { ...none, ends: true }),
    "Enter an end time, or choose Remove end time.",
  );
  assert.equal(checkItemForm({ ...event, ends: "", allDay: true }, none), "");
  assert.equal(checkItemForm({ ...event, ends: "", keptTimes: {} }, none), "");
  for (const field of ["date", "starts", "ends"]) {
    assert.equal(checkItemForm(event, { ...none, [field]: true }), "Enter a valid date and time.", field);
  }
  // The hook reports all four fields whatever the kind, so each kind must ignore the other's.
  assert.equal(checkItemForm(task, { ...none, starts: true, ends: true }), "");
  assert.equal(checkItemForm(event, { ...none, time: true }), "");
});

test("itemFormInput passes readItemForm the same input as today", () => {
  const base = {
    title: "x", date: "2026-12-07", starts: "09:00", allDay: false, important: false, roles: {},
    keptTimes: null, visibility: "everyone",
  };
  const input = (fields) => itemFormInput({ ...base, ...fields });
  assert.equal(input({ kind: "task", taskDate: null, time: null, ends: null }).date, "");
  assert.equal(input({ kind: "task", taskDate: "2026-12-08", time: null, ends: null }).date, "2026-12-08");
  assert.equal(input({ kind: "task", taskDate: "2026-12-08", time: null, ends: null }).time, "");
  assert.equal(input({ kind: "task", taskDate: "2026-12-08", time: "15:00", ends: null }).time, "15:00");
  assert.equal(input({ kind: "event", taskDate: null, time: null, ends: null }).date, "2026-12-07");
  assert.equal(input({ kind: "event", taskDate: null, time: null, ends: null }).ends, "");
  assert.equal(input({ kind: "event", taskDate: null, time: null, ends: "10:30" }).ends, "10:30");
  const values = readItemForm(input({ kind: "event", taskDate: null, time: null, ends: null })).values;
  assert.equal(values.endsAt, null);
  const trip = { startsAt: new Date(2026, 11, 7, 22, 0), endsAt: new Date(2026, 11, 9, 10, 0), allDay: false };
  const kept = readItemForm(input({ kind: "event", taskDate: null, time: null, ends: null, keptTimes: trip })).values;
  assertFields(kept, trip);
});
