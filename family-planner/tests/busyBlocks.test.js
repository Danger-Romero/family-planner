import assert from "node:assert/strict";
import test from "node:test";
import { Parse, session, timestamp, pointer, saved, familyRow, memberRow, itemRow, assignmentRow } from "./parseMock.js";
import { loadBusyBlocks, mergeBusyBlocks, syncBusyBlocks } from "../src/services/items/busyBlockService.js";
import { loadFamilyData } from "../src/services/family/familyDataService.js";
import { addItem, updateItem, setItemCompleted, deleteItem } from "../src/services/items/itemService.js";
import { addMember } from "../src/services/family/memberService.js";
import { buildMemberCalendars } from "../src/services/planning/calendar.js";
import { planMyDay, readItemForm } from "../src/services/planning/myDay.js";

const family = { id: "family1" };
const members = [
  { id: "member1", family: "family1", user: "owner", memberType: "child" },
  { id: "member2", family: "family1", user: "adult", memberType: "adult" },
  { id: "member3", family: "family1", user: null, memberType: "child" },
];
const blockACL = { owner: { read: true, write: true }, adult: { read: true, write: true } };
const start = new Date("2026-12-03T14:00:00.000Z");
const end = new Date("2026-12-03T15:00:00.000Z");
const date = (value) => ({ __type: "Date", iso: value.toISOString() });
const privateRow = (extra = {}) => ({ ...itemRow(), visibility: "onlyMe", completed: false, ...extra });
const parseItem = (extra = {}) => Parse.Object.fromJSON({ className: "Item", ...privateRow(extra) });
const blockRow = (id = "block1", memberId = "member1", extra = {}) => ({
  objectId: id, family: pointer("Family", "family1"), item: pointer("Item", "item1"),
  member: pointer("Member", memberId), kind: "task", allDay: false, ACL: blockACL, createdAt: timestamp, ...extra,
});

function memberRows() {
  return members.map((member) => {
    const row = { ...memberRow(member.memberType, member.id), name: member.id };
    if (member.user) row.user = pointer("_User", member.user);
    else delete row.user;
    return row;
  });
}

function blockQuery(api, rows) {
  api.reply("GET", "classes/Busy_Block", (body) => {
    assert.deepEqual(body.where.item, pointer("Item", "item1"));
    return { results: rows };
  });
}

function saveBlocks(api, check, ids = ["block1"]) {
  api.reply("POST", "batch", (body) => {
    check(body.requests);
    return ids.map((id) => ({ success: saved(id) }));
  });
}

function removeBlocks(api, ids) {
  api.reply("POST", "batch", (body) => {
    assert.deepEqual(body.requests.map((request) => [request.method, request.path]),
      ids.map((id) => ["DELETE", "/parse/classes/Busy_Block/" + id]));
    return ids.map(() => ({ success: {} }));
  });
}

function itemQuery(api, row = privateRow()) {
  api.reply("GET", "classes/Item", { results: [row] });
}

function peopleQuery(api, rows = []) {
  api.reply("GET", "classes/Assignment", { results: rows });
}

function membersQuery(api) {
  api.reply("GET", "classes/Member", { results: memberRows() });
}

test("an unassigned private task gets one creator block containing only the allowed fields", async (t) => {
  const api = session(t);
  blockQuery(api, []);
  saveBlocks(api, ([request]) => {
    assert.equal(request.method, "POST");
    assert.equal(request.path, "/parse/classes/Busy_Block");
    assert.deepEqual(request.body, {
      family: pointer("Family", "family1"), item: pointer("Item", "item1"),
      member: pointer("Member", "member1"), kind: "task", allDay: false, ACL: blockACL,
    });
  });
  await syncBusyBlocks(parseItem({ title: "Secret", note: "Secret note", manuallyUrgent: true }), [], members);
});

test("event blocks preserve dates and allDay, deduplicate roles, and support members without accounts", async (t) => {
  const api = session(t);
  blockQuery(api, []);
  saveBlocks(api, (requests) => {
    assert.equal(requests.length, 2);
    assert.deepEqual(requests.map((request) => request.body.member.objectId), ["member2", "member3"]);
    for (const { body } of requests) {
      assert.equal(body.kind, "event");
      assert.equal(body.allDay, true);
      assert.deepEqual(body.startsAt, date(start));
      assert.deepEqual(body.endsAt, date(end));
      assert.deepEqual(body.ACL, blockACL);
      for (const field of ["title", "note", "role", "visibility", "completed", "dueAt", "manuallyUrgent"]) {
        assert.equal(body[field], undefined);
      }
    }
  }, ["block2", "block3"]);
  await syncBusyBlocks(parseItem({ kind: "event", startsAt: date(start), endsAt: date(end), allDay: true }), [
    { member: "member2", role: "responsible" }, { member: "member2", role: "attending" }, { member: "member3", role: "attending" },
  ], members);
});

test("rescheduling retains existing block IDs, clears removed dates, and removes deselected members last", async (t) => {
  const api = session(t);
  blockQuery(api, [
    blockRow("block1", "member1", { kind: "event", startsAt: date(start), endsAt: date(end) }),
    blockRow("oldMember", "member2"),
  ]);
  const later = new Date(end.getTime() + 60_000);
  api.reply("POST", "batch", (body) => {
    const [existing, added] = body.requests;
    assert.equal(existing.method, "PUT");
    assert.equal(existing.path, "/parse/classes/Busy_Block/block1");
    assert.deepEqual(existing.body, { startsAt: date(later), endsAt: { __op: "Delete" } });
    assert.equal(added.method, "POST");
    assert.equal(added.body.member.objectId, "member3");
    return [{ success: { updatedAt: timestamp } }, { success: saved("block3") }];
  });
  removeBlocks(api, ["oldMember"]);
  await syncBusyBlocks(parseItem({ kind: "event", startsAt: date(later) }),
    [{ member: "member1" }, { member: "member3" }], members);
});

test("synchronizing unchanged blocks needs no writes", async (t) => {
  const api = session(t);
  blockQuery(api, [blockRow()]);
  await syncBusyBlocks(parseItem(), [], members);
  assert.equal(api.calls.length, 1);
});

test("a duplicate pair reloads and reuses the concurrently saved block", async (t) => {
  const api = session(t);
  blockQuery(api, []);
  api.reply("POST", "batch", [{ error: { code: Parse.Error.DUPLICATE_VALUE, error: "Unique item/member" } }]);
  blockQuery(api, [blockRow()]);
  await syncBusyBlocks(parseItem(), [], members);
  assert.equal(api.calls.filter((call) => call.method === "POST").length, 1);
});

test("a duplicate conflict stops after one retry", async (t) => {
  const api = session(t);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    blockQuery(api, []);
    api.reply("POST", "batch", [{ error: { code: Parse.Error.DUPLICATE_VALUE, error: "Unique item/member" } }]);
  }
  await assert.rejects(syncBusyBlocks(parseItem(), [], members), { code: Parse.Error.DUPLICATE_VALUE });
});

test("retrying a partial block save creates only the missing member's block", async (t) => {
  const api = session(t);
  const assignments = [{ member: "member1" }, { member: "member2" }];
  blockQuery(api, []);
  api.reply("POST", "batch", [
    { success: saved("block1") },
    { error: { code: Parse.Error.OPERATION_FORBIDDEN, error: "Save denied" } },
  ]);
  await assert.rejects(syncBusyBlocks(parseItem(), assignments, members), { code: Parse.Error.OPERATION_FORBIDDEN });
  blockQuery(api, [blockRow()]);
  saveBlocks(api, (requests) => {
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].body.member.objectId, "member2");
  }, ["block2"]);
  await syncBusyBlocks(parseItem(), assignments, members);
});

for (const values of [{ visibility: "everyone" }, { completed: true }]) {
  test(`blocks are removed for ${values.completed ? "completed private tasks" : "shared Items"}`, async (t) => {
    const api = session(t);
    blockQuery(api, [blockRow(), blockRow("block2", "member2")]);
    removeBlocks(api, ["block1", "block2"]);
    await syncBusyBlocks(parseItem(values), [], []);
  });
}

test("loading blocks filters by family and returns only safe scheduling fields", async (t) => {
  const api = session(t);
  api.reply("GET", "classes/Busy_Block", (body) => {
    assert.deepEqual(body.where.family, pointer("Family", "family1"));
    return { results: [blockRow("block1", "member1", { dueAt: date(start), title: "Secret", note: "Secret" })] };
  });
  assert.deepEqual(await loadBusyBlocks(family), [{
    id: "block1", family: "family1", item: "item1", member: "member1", kind: "task",
    dueAt: start, startsAt: null, endsAt: null, allDay: false,
  }]);
});

test("merging prefers readable Items and groups a private task into one sanitized placeholder", () => {
  const own = { id: "own", title: "Own details", visibility: "onlyMe" };
  const blocks = [
    { item: "own", member: "member1", kind: "task" },
    { item: "hidden", member: "member2", kind: "task", dueAt: start, title: "Secret", note: "Secret", manuallyUrgent: true },
    { item: "hidden", member: "member3", kind: "task", dueAt: start },
    { item: "hidden", member: "member2", kind: "task", dueAt: start },
  ];
  const merged = mergeBusyBlocks([own], blocks);
  assert.equal(merged.length, 2);
  assert.equal(merged[0], own);
  assert.deepEqual(merged[1].memberIds, ["member2", "member3"]);
  assert.equal(merged[1].title, "Private task");
  assert.equal(merged[1].dueAt, start);
  assert.equal(merged[1].manuallyUrgent, false);
  assert.equal(JSON.stringify(merged[1]).includes("Secret"), false);
  assert.equal(Object.hasOwn(merged[1], "note"), false);
});

test("wall data hides the signed-in creator's details and ignores blocks for completed or shared Items", () => {
  const items = [
    { id: "own", title: "Secret title", note: "Secret note", visibility: "onlyMe", kind: "task" },
    { id: "done", title: "Secret completed title", visibility: "onlyMe", kind: "task", completed: true },
    { id: "shared", title: "Visible", visibility: "everyone", kind: "task" },
  ];
  const blocks = items.map((item) => ({ item: item.id, member: "member1", kind: "task" }));
  const merged = mergeBusyBlocks(items, blocks, { hidePrivateDetails: true });
  assert.deepEqual(merged.map((item) => item.title), ["Visible", "Private task"]);
  assert.equal(JSON.stringify(merged).includes("Secret"), false);
});

for (const hidePrivateDetails of [false, true]) {
  test(`family data loads placeholders without requesting hidden Assignments (${hidePrivateDetails ? "wall" : "personal"})`, async (t) => {
    const api = session(t);
    api.reply("GET", "classes/Item", { results: [privateRow(), itemRow("shared")] });
    membersQuery(api);
    api.reply("GET", "classes/Busy_Block", { results: [blockRow(), blockRow("hiddenBlock", "member2", {
      item: pointer("Item", "hidden"), kind: "event", startsAt: date(start), endsAt: date(end),
    })] });
    api.reply("GET", "classes/Assignment", (body) => {
      assert.deepEqual(body.where.item.$in.map((item) => item.objectId), hidePrivateDetails ? ["shared"] : ["item1", "shared"]);
      return { results: [] };
    });
    const data = await loadFamilyData(family, { hidePrivateDetails });
    assert.equal(data.items.find((item) => item.id === "item1").isPrivatePlaceholder === true, hidePrivateDetails);
    assert.equal(data.items.find((item) => item.id === "hidden").title, "Busy");
  });
}

test("private tasks have their own My Day section and private events use block membership in the calendar", () => {
  const placeholders = mergeBusyBlocks([], [
    { item: "undated", member: "member2", kind: "task" },
    { item: "dated", member: "member2", kind: "task", dueAt: start },
    { item: "event", member: "member2", kind: "event", startsAt: start, endsAt: end },
    { item: "event", member: "member3", kind: "event", startsAt: start, endsAt: end },
  ]);
  const plan = planMyDay(placeholders, [], members, "member1", start);
  assert.deepEqual(plan.privateTasks.map((item) => item.id), ["dated", "undated"]);
  assert.deepEqual([plan.urgent, plan.mine, plan.unassigned], [[], [], []]);
  assert.equal(plan.eventsToday[0].title, "Busy");
  const calendars = buildMemberCalendars({ items: placeholders, members, assignments: [] }, start);
  assert.deepEqual(calendars.map(({ events }) => events.map((event) => event.id)), [[], ["event"], ["event"]]);
  assert.equal(calendars[1].events[0].isPrivatePlaceholder, true);
});

test("the item form preserves explicit visibility for tasks, timed, all-day and multi-day events", () => {
  const form = {
    kind: "task", title: "Private", date: "2026-12-03", time: "", starts: "15:00", ends: "16:00",
    allDay: false, important: false, roles: {}, visibility: "onlyMe",
  };
  for (const extra of [{}, { kind: "event" }, { kind: "event", allDay: true },
    { kind: "event", keptTimes: { startsAt: start, endsAt: end, allDay: false } }]) {
    assert.equal(readItemForm({ ...form, ...extra }).values.visibility, "onlyMe");
  }
  assert.match(readItemForm({ ...form, visibility: "adults" }).error, /everyone or onlyMe/);
});

test("creators can find their private tasks assigned to others and their unassigned private calendar events", () => {
  const ownTask = { id: "task", kind: "task", title: "Own task", visibility: "onlyMe", createdBy: "member1", completed: false };
  const assignments = [{ item: "task", member: "member2", role: "responsible" }];
  const plan = planMyDay([ownTask], assignments, members, "member1", start);
  assert.deepEqual(plan.mine, [ownTask]);
  const ownEvent = { id: "event", kind: "event", title: "Own event", visibility: "onlyMe", createdBy: "member1", startsAt: start, endsAt: end };
  const calendars = buildMemberCalendars({ items: [ownEvent], members, assignments: [] }, start);
  assert.deepEqual(calendars.map(({ events }) => events.map((event) => event.id)), [["event"], [], []]);
});

test("completion removes private task blocks, and reopening recreates the assigned member's block", async (t) => {
  const api = session(t);
  itemQuery(api);
  api.reply("PUT", "classes/Item/item1", (body) => {
    assert.deepEqual(body, { completed: true });
    return { updatedAt: timestamp };
  });
  blockQuery(api, [blockRow()]);
  removeBlocks(api, ["block1"]);
  await setItemCompleted("item1", true);

  itemQuery(api, privateRow({ completed: true }));
  api.reply("PUT", "classes/Item/item1", { updatedAt: timestamp });
  peopleQuery(api, [assignmentRow("assignment1", "member2")]);
  membersQuery(api);
  blockQuery(api, []);
  saveBlocks(api, ([request]) => assert.equal(request.body.member.objectId, "member2"), ["block2"]);
  await setItemCompleted("item1", false);
});

test("a failed availability save retains the new Item ID and retrying does not create another Item", async (t) => {
  const api = session(t);
  const values = { kind: "task", title: "Private", visibility: "onlyMe" };
  const failure = new Parse.Error(Parse.Error.CONNECTION_FAILED, "Lost connection");
  membersQuery(api);
  api.reply("POST", "classes/Item", saved("item1"));
  api.reply("GET", "classes/Busy_Block", () => { throw failure; });
  await assert.rejects(addItem(family, members[0], values), (error) => {
    assert.equal(error.item.id, "item1");
    assert.equal(error.item.visibility, "onlyMe");
    assert.equal(error.cause, failure);
    return true;
  });
  itemQuery(api);
  membersQuery(api);
  peopleQuery(api);
  api.reply("PUT", "classes/Item/item1", { updatedAt: timestamp });
  peopleQuery(api);
  blockQuery(api, []);
  saveBlocks(api, ([request]) => assert.equal(request.body.member.objectId, "member1"));
  await updateItem("item1", values);
  assert.equal(api.calls.filter((call) => call.method === "POST" && call.path === "classes/Item").length, 1);
});

test("block cleanup must succeed before deleting its Item", async (t) => {
  const api = session(t);
  peopleQuery(api);
  blockQuery(api, [blockRow()]);
  api.reply("POST", "batch", [{ error: { code: Parse.Error.OPERATION_FORBIDDEN, error: "Delete denied" } }]);
  await assert.rejects(deleteItem("item1"));
  assert.ok(api.calls.every((call) => call.method !== "DELETE"));
  peopleQuery(api);
  blockQuery(api, [blockRow()]);
  removeBlocks(api, ["block1"]);
  api.reply("DELETE", "classes/Item/item1", {});
  await deleteItem("item1");
});

for (const memberType of ["adult", "child"]) {
  test(`adding a linked ${memberType} shares existing blocks and preserves the child creator's write access`, async (t) => {
    const api = session(t);
    api.reply("GET", "classes/Member", { results: [memberRow()] });
    api.reply("GET", "classes/_User", { results: [{ objectId: "bob", username: "Bob" }] });
    api.reply("GET", "classes/Member", { results: [memberRow(), {
      ...memberRow("child", "kidMember"), user: pointer("_User", "kid"),
    }] });
    api.reply("POST", "classes/Member", saved("bobMember"));
    api.reply("GET", "classes/Family", { results: [familyRow()] });
    api.reply("GET", "classes/Item", { results: [] });
    api.reply("GET", "classes/Busy_Block", { results: [blockRow("block1", "kidMember", {
      ACL: { owner: { read: true, write: true }, kid: { read: true, write: true } },
    })] });
    api.reply("POST", "batch", (body) => {
      const block = body.requests.find((request) => request.path === "/parse/classes/Busy_Block/block1");
      assert.deepEqual(block.body.ACL, {
        owner: { read: true, write: true }, kid: { read: true, write: true },
        bob: memberType === "adult" ? { read: true, write: true } : { read: true },
      });
      assert.ok(body.requests.every((request) => !request.path.includes("/Item/") && !request.path.includes("/Assignment/")));
      return body.requests.map(() => ({ success: { updatedAt: timestamp } }));
    });
    assert.equal((await addMember({ name: "Bob", username: "Bob", memberType })).id, "bobMember");
  });
}
