import assert from "node:assert/strict";
import test from "node:test";
import { planWallDisplay, watchWallDisplay } from "../src/services/planning/wallDisplay.js";

const MINUTE = 60_000;
const start = new Date(2026, 11, 1, 23, 59, 45).getTime();
const settle = () => new Promise((resolve) => setImmediate(resolve));

const at = (day, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute);
const task = (id, fields = {}) => ({ id, title: id, kind: "task", completed: false, dueAt: null, ...fields });
const event = (id, startsAt, endsAt = null, allDay = false) =>
  ({ id, title: id, kind: "event", startsAt, endsAt, allDay });
const sectionIds = (plan) => Object.fromEntries(
  Object.entries(plan).map(([section, items]) => [section, items.map((item) => item.id)]),
);

test("the wall planner keeps the whole family's urgent, scheduled and anytime items", () => {
  const items = Object.freeze([
    task("Parent's task", { dueAt: at(1, 20) }),
    task("Child's task"),
    task("Buy milk"),
    task("overdue", { dueAt: at(1, 11) }),
    task("soon", { dueAt: at(1, 15) }),
    task("flagged", { manuallyUrgent: true }),
    task("done today", { dueAt: at(1, 10), completed: true }),
    task("done undated", { completed: true }),
    task("tomorrow", { dueAt: at(2, 12) }),
    event("All day", at(1), null, true),
    event("Multi-day", at(0, 20), at(3)),
    event("morning event", at(1, 9), at(1, 10)),
    event("tomorrow's event", at(2, 9), at(2, 10)),
  ].map(Object.freeze));
  assert.deepEqual(sectionIds(planWallDisplay(items, at(1, 12))), {
    urgent: ["overdue", "soon", "flagged"],
    schedule: ["All day", "Multi-day", "morning event", "done today", "Parent's task"],
    anytime: ["Buy milk", "Child's task"],
  });
});

test("the wall planner advances the schedule at midnight and uses exclusive event ends", () => {
  const items = [
    event("ending at midnight", at(1, 23), at(2)),
    event("overnight", at(1, 23), at(2, 1)),
    event("starts at midnight", at(2), at(2, 1)),
    event("no end", at(1, 23)),
    event("all day tomorrow", at(2), null, true),
    task("completed tomorrow", { dueAt: at(2), completed: true }),
  ];
  assert.deepEqual(sectionIds(planWallDisplay(items, at(1, 23, 59))).schedule,
    ["ending at midnight", "no end", "overnight"]);
  assert.deepEqual(sectionIds(planWallDisplay(items, at(2))).schedule,
    ["all day tomorrow", "completed tomorrow", "overnight", "starts at midnight"]);
  assert.deepEqual(sectionIds(planWallDisplay([], at(2))), { urgent: [], schedule: [], anytime: [] });
});

function watch(t, load = async () => ({ items: [] })) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const originals = ["document", "window"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  const document = new EventTarget();
  document.visibilityState = "visible";
  const window = new EventTarget();
  Object.defineProperty(globalThis, "document", { configurable: true, value: document });
  Object.defineProperty(globalThis, "window", { configurable: true, value: window });

  const times = [];
  const datasets = [];
  const errors = [];
  const stop = watchWallDisplay({
    load,
    onTime: (now) => times.push(now),
    onData: (data) => datasets.push(data),
    onError: (error) => errors.push(error),
  });
  t.after(() => {
    stop();
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  return { document, window, times, datasets, errors, stop };
}

test("the clock updates on the minute and advances to the next local day at midnight", (t) => {
  const { times } = watch(t);
  assert.equal(times.at(-1).getTime(), start);
  t.mock.timers.tick(14_999);
  assert.equal(times.length, 1);
  t.mock.timers.tick(1);
  assert.equal(times.at(-1).getTime(), start + 15_000);
  assert.equal(times.at(-1).getDate(), 2);
  assert.equal(times.at(-1).getHours(), 0);
  assert.equal(times.at(-1).getMinutes(), 0);
  t.mock.timers.tick(MINUTE);
  assert.equal(times.at(-1).getTime(), start + 75_000);
});

test("minute polling and focus events never overlap a pending request", async (t) => {
  const pending = [];
  const { window, datasets } = watch(t, () => new Promise((resolve) => pending.push(resolve)));
  assert.equal(pending.length, 1);
  t.mock.timers.tick(2 * MINUTE);
  window.dispatchEvent(new Event("focus"));
  assert.equal(pending.length, 1);

  pending[0]({ items: ["first"] });
  await settle();
  t.mock.timers.tick(MINUTE);
  assert.equal(pending.length, 2);
  pending[1]({ items: ["second"] });
  await settle();
  assert.deepEqual(datasets, [{ items: ["first"] }, { items: ["second"] }]);
});

test("hidden tabs pause requests, then visibility, focus and connectivity resync immediately", async (t) => {
  let requests = 0;
  const { document, window, times } = watch(t, async () => ({ version: ++requests }));
  await settle();
  document.visibilityState = "hidden";
  t.mock.timers.tick(MINUTE);
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(new Event("focus"));
  assert.equal(requests, 1);

  const afterSleep = start + 2 * 60 * MINUTE;
  t.mock.timers.setTime(afterSleep);
  document.visibilityState = "visible";
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(times.at(-1).getTime(), afterSleep);
  assert.equal(requests, 2);
  await settle();
  window.dispatchEvent(new Event("focus"));
  assert.equal(requests, 3);
  await settle();
  window.dispatchEvent(new Event("online"));
  assert.equal(requests, 4);
  await settle();
});

test("failed refreshes report an error and the next poll can deliver fresh data", async (t) => {
  let requests = 0;
  const failure = new Error("Offline");
  const { datasets, errors } = watch(t, async () => {
    requests += 1;
    if (requests === 2) throw failure;
    return { version: requests };
  });
  await settle();
  t.mock.timers.tick(MINUTE);
  await settle();
  assert.deepEqual(datasets, [{ version: 1 }]);
  assert.deepEqual(errors, [failure]);
  t.mock.timers.tick(MINUTE);
  await settle();
  assert.deepEqual(datasets, [{ version: 1 }, { version: 3 }]);
});

test("cleanup stops timers and listeners and ignores a late request failure", async (t) => {
  let requests = 0;
  let reject;
  const { document, window, times, datasets, errors, stop } = watch(t, () => {
    requests += 1;
    return new Promise((resolve, fail) => { reject = fail; });
  });
  stop();
  t.mock.timers.tick(2 * MINUTE);
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(new Event("focus"));
  window.dispatchEvent(new Event("online"));
  reject(new Error("Late failure"));
  await settle();
  assert.equal(requests, 1);
  assert.equal(times.length, 1);
  assert.deepEqual(datasets, []);
  assert.deepEqual(errors, []);
});
