import assert from "node:assert/strict";
import test from "node:test";
import { UNDO_SECONDS, createPendingDelete } from "../src/services/items/pendingDelete.js";

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const committed = [];
  const changes = [];
  const pending = createPendingDelete({
    commit: async (item) => { committed.push(item.id); },
    onChange: (item) => changes.push(item?.id ?? null),
  });
  return { pending, committed, changes };
}

test("an item is deleted when the undo time is up, not before", (t) => {
  const { pending, committed, changes } = setup(t);
  pending.start({ id: "a" });
  assert.deepEqual(changes, ["a"]);
  t.mock.timers.tick(UNDO_SECONDS * 1000 - 1);
  assert.deepEqual(committed, []);
  t.mock.timers.tick(1);
  assert.deepEqual(committed, ["a"]);
  assert.deepEqual(changes, ["a", null]);
});

test("undo cancels the delete for good", (t) => {
  const { pending, committed, changes } = setup(t);
  pending.start({ id: "a" });
  pending.undo();
  t.mock.timers.tick(UNDO_SECONDS * 1000);
  assert.deepEqual(committed, []);
  assert.deepEqual(changes, ["a", null]);
});

test("deleting a second item finishes the first one at once", (t) => {
  const { pending, committed, changes } = setup(t);
  pending.start({ id: "a" });
  t.mock.timers.tick(1000);
  pending.start({ id: "b" });
  assert.deepEqual(committed, ["a"]);
  assert.deepEqual(changes, ["a", null, "b"]);
  // b gets its own full undo time.
  t.mock.timers.tick(UNDO_SECONDS * 1000 - 1);
  assert.deepEqual(committed, ["a"]);
  t.mock.timers.tick(1);
  assert.deepEqual(committed, ["a", "b"]);
});

test("flush deletes the pending item now, and only once", async (t) => {
  const { pending, committed } = setup(t);
  pending.start({ id: "a" });
  await pending.flush();
  await pending.flush();
  t.mock.timers.tick(UNDO_SECONDS * 1000);
  pending.undo();
  assert.deepEqual(committed, ["a"]);
});

test("flush and undo do nothing when nothing is pending", async (t) => {
  const { pending, committed, changes } = setup(t);
  await pending.flush();
  pending.undo();
  assert.deepEqual(committed, []);
  assert.deepEqual(changes, []);
});
