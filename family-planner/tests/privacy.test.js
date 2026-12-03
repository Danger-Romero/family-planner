import assert from "node:assert/strict";
import test from "node:test";
import { Parse, session, timestamp, pointer, saved, familyRow, memberRow, itemRow, assignmentRow } from "./parseMock.js";
import { createItemACL, createBusyBlockACL } from "../src/services/family/familyAccess.js";
import { addItem, updateItem } from "../src/services/items/itemService.js";
import { saveAssignments } from "../src/services/assignments/assignmentService.js";
import { addMember } from "../src/services/family/memberService.js";

const family = { id: "family1" };
// The creator is a child, so tests also cover private Items owned by non-adults.
const members = [
  { id: "member1", family: "family1", user: "owner", memberType: "child" },
  { id: "member2", family: "family1", user: "adult", memberType: "adult" },
  { id: "member3", family: "family1", user: "sibling", memberType: "child" },
  { id: "member4", family: "family1", user: null, memberType: "child" },
];
const privateACL = { owner: { read: true, write: true } };
const sharedACL = {
  owner: { read: true, write: true },
  adult: { read: true, write: true },
  sibling: { read: true, write: true },
};
const responsible = { member: "member1", role: "responsible" };

function memberRows() {
  return members.map((member) => {
    const row = { ...memberRow(member.memberType, member.id), name: member.id };
    if (member.user) row.user = pointer("_User", member.user);
    else delete row.user;
    return row;
  });
}

function itemReply(api, visibility = "everyone", extra = {}) {
  api.reply("GET", "classes/Item", (body) => {
    assert.equal(body.where.objectId, "item1");
    return { results: [{ ...itemRow(), visibility, ACL: visibility === "onlyMe" ? privateACL : sharedACL, ...extra }] };
  });
}

function membersReply(api) {
  api.reply("GET", "classes/Member", (body) => {
    assert.deepEqual(body.where.family, pointer("Family", "family1"));
    return { results: memberRows() };
  });
}

function assignmentsReply(api, rows) {
  api.reply("GET", "classes/Assignment", (body) => {
    assert.deepEqual(body.where.item, { $in: [pointer("Item", "item1")] });
    return { results: rows };
  });
}

function aclUpdateReply(api, ids, acl, responses = ids.map(() => ({ success: { updatedAt: timestamp } }))) {
  api.reply("POST", "batch", (body) => {
    assert.equal(body.requests.length, ids.length);
    body.requests.forEach((request, index) => {
      assert.equal(request.method, "PUT");
      assert.equal(request.path, "/parse/classes/Assignment/" + ids[index]);
      assert.deepEqual(request.body, { ACL: acl });
    });
    return responses;
  });
}

function itemUpdateReply(api, visibility, acl) {
  api.reply("PUT", "classes/Item/item1", (body) => {
    assert.equal(body.visibility, visibility);
    assert.deepEqual(body.ACL, acl);
    return { updatedAt: timestamp };
  });
}

function availabilityReply(api, visibility, rows = [assignmentRow()]) {
  if (visibility === "onlyMe") assignmentsReply(api, rows);
  api.reply("GET", "classes/Busy_Block", { results: visibility === "everyone" ? [] : rows.map((row, index) => ({
    objectId: "block" + index, family: pointer("Family", "family1"), item: pointer("Item", "item1"),
    member: row.member, kind: "task", allDay: false,
    ACL: createBusyBlockACL(members, "member1").toJSON(), createdAt: timestamp,
  })) });
}

test("private Item ACLs use the original creator's account, including child creators", () => {
  assert.deepEqual(createItemACL(members, "member1", "onlyMe").toJSON(), privateACL);
  assert.deepEqual(createItemACL(members, "member2", "onlyMe").toJSON(), {
    adult: { read: true, write: true },
  });
  assert.deepEqual(createItemACL(members, "member1").toJSON(), sharedACL);
});

test("unsupported visibility and private creators without accounts are rejected", () => {
  for (const visibility of ["adults", "private", "", null, true]) {
    assert.throws(() => createItemACL(members, "member1", visibility), /everyone or onlyMe/);
  }
  for (const creatorId of ["member4", "missing", null]) {
    assert.throws(() => createItemACL(members, creatorId, "onlyMe"), /creator needs a linked account/);
    assert.throws(() => createBusyBlockACL(members, creatorId), /creator needs a linked account/);
  }
});

test("Busy Block ACLs allow family reads and only creator/adult writes", () => {
  assert.deepEqual(createBusyBlockACL(members, "member1").toJSON(), {
    owner: { read: true, write: true },
    adult: { read: true, write: true },
    sibling: { read: true },
  });
  assert.deepEqual(createBusyBlockACL(members, "member2").toJSON(), {
    owner: { read: true },
    adult: { read: true, write: true },
    sibling: { read: true },
  });
});

for (const kind of ["task", "event"]) {
  test(`a new private ${kind} has creator-only permissions in its first save`, async (t) => {
    const api = session(t);
    membersReply(api);
    api.reply("POST", "classes/Item", (body) => {
      assert.equal(body.visibility, "onlyMe");
      assert.deepEqual(body.ACL, privateACL);
      assert.deepEqual(body.createdBy, pointer("Member", "member1"));
      return saved("item1");
    });
    api.reply("GET", "classes/Busy_Block", { results: [] });
    api.reply("POST", "batch", (body) => {
      assert.equal(body.requests.length, 1);
      assert.equal(body.requests[0].path, "/parse/classes/Busy_Block");
      assert.deepEqual(body.requests[0].body.ACL, createBusyBlockACL(members, "member1").toJSON());
      assert.equal(body.requests[0].body.title, undefined);
      return [{ success: saved("block1") }];
    });
    const item = await addItem(family, members[0], {
      kind, title: "Private details", visibility: "onlyMe",
      ...(kind === "event" ? { startsAt: new Date(timestamp) } : {}),
    });
    assert.equal(item.visibility, "onlyMe");
  });
}

test("invalid visibility cannot be persisted through Item services", async (t) => {
  const api = session(t);
  membersReply(api);
  await assert.rejects(addItem(family, members[0], {
    kind: "task", title: "Private details", visibility: "adults",
  }), /everyone or onlyMe/);

  itemReply(api);
  membersReply(api);
  await assert.rejects(updateItem("item1", {
    kind: "task", title: "Private details", visibility: "adults",
  }), /everyone or onlyMe/);
  assert.ok(api.calls.every((call) => call.method === "GET"));
});

test("making an Item private restricts its unchanged Assignments before saving the Item", async (t) => {
  const api = session(t);
  itemReply(api);
  membersReply(api);
  assignmentsReply(api, [{ ...assignmentRow(), ACL: sharedACL }]);
  aclUpdateReply(api, ["assignment1"], privateACL);
  itemUpdateReply(api, "onlyMe", privateACL);
  availabilityReply(api, "onlyMe");

  const item = await updateItem("item1", { kind: "task", title: "Private details", visibility: "onlyMe" });
  assert.equal(item.visibility, "onlyMe");
  assert.deepEqual(api.calls.filter((call) => call.method !== "GET").map((call) => call.path), [
    "batch", "classes/Item/item1",
  ]);
});

test("editing a private Item without a visibility value retains its privacy", async (t) => {
  const api = session(t);
  itemReply(api, "onlyMe");
  membersReply(api);
  assignmentsReply(api, [assignmentRow()]);
  itemUpdateReply(api, "onlyMe", privateACL);
  availabilityReply(api, "onlyMe");

  const item = await updateItem("item1", { kind: "task", title: "Updated private details" });
  assert.equal(item.visibility, "onlyMe");
  assert.equal(api.calls.filter((call) => call.path === "batch").length, 0);
});

test("sharing a private Item saves the shared Item before expanding Assignment access", async (t) => {
  const api = session(t);
  itemReply(api, "onlyMe");
  membersReply(api);
  itemUpdateReply(api, "everyone", sharedACL);
  assignmentsReply(api, [assignmentRow()]);
  aclUpdateReply(api, ["assignment1"], sharedACL);
  availabilityReply(api, "everyone");

  assert.equal((await updateItem("item1", { kind: "task", title: "Shared", visibility: "everyone" })).visibility, "everyone");
  assert.deepEqual(api.calls.filter((call) => call.method !== "GET").map((call) => call.path), [
    "classes/Item/item1", "batch",
  ]);
});

test("a failed Item sharing save never expands Assignment permissions", async (t) => {
  const api = session(t);
  const failure = new Parse.Error(Parse.Error.CONNECTION_FAILED, "Item save failed");
  itemReply(api, "onlyMe");
  membersReply(api);
  api.reply("PUT", "classes/Item/item1", () => { throw failure; });

  await assert.rejects(updateItem("item1", { kind: "task", title: "Shared", visibility: "everyone" }),
    (error) => error === failure);
  assert.ok(api.calls.every((call) => call.path !== "classes/Assignment" && call.path !== "batch"));
});

test("failed Assignment restriction prevents an Item save and a retry repairs only unfinished ACLs", async (t) => {
  const api = session(t);
  const rows = [assignmentRow(), assignmentRow("assignment2", "member2", "attending")];
  itemReply(api);
  membersReply(api);
  assignmentsReply(api, rows.map((row) => ({ ...row, ACL: sharedACL })));
  aclUpdateReply(api, ["assignment1", "assignment2"], privateACL, [
    { success: { updatedAt: timestamp } },
    { error: { code: Parse.Error.OPERATION_FORBIDDEN, error: "ACL update denied" } },
  ]);
  const values = { kind: "task", title: "Private details", visibility: "onlyMe" };
  await assert.rejects(updateItem("item1", values), { code: Parse.Error.OPERATION_FORBIDDEN });
  assert.ok(api.calls.every((call) => call.path !== "classes/Item/item1"));

  itemReply(api);
  membersReply(api);
  assignmentsReply(api, [rows[0], { ...rows[1], ACL: sharedACL }]);
  aclUpdateReply(api, ["assignment2"], privateACL);
  itemUpdateReply(api, "onlyMe", privateACL);
  availabilityReply(api, "onlyMe", rows);
  assert.equal((await updateItem("item1", values)).visibility, "onlyMe");
});

test("retrying a shared visibility save repairs Assignments after the Item was already saved", async (t) => {
  const api = session(t);
  const values = { kind: "task", title: "Shared", visibility: "everyone" };
  const failure = new Parse.Error(Parse.Error.CONNECTION_FAILED, "Connection lost");
  itemReply(api, "onlyMe");
  membersReply(api);
  itemUpdateReply(api, "everyone", sharedACL);
  api.reply("GET", "classes/Assignment", () => { throw failure; });
  await assert.rejects(updateItem("item1", values), (error) => error.cause === failure && error.item.id === "item1");

  itemReply(api, "everyone");
  membersReply(api);
  itemUpdateReply(api, "everyone", sharedACL);
  assignmentsReply(api, [assignmentRow()]);
  aclUpdateReply(api, ["assignment1"], sharedACL);
  availabilityReply(api, "everyone");
  assert.equal((await updateItem("item1", values)).visibility, "everyone");
});

test("Item services do not transfer private ownership to the member performing an edit", async (t) => {
  const api = session(t);
  for (const [previous, next] of [["everyone", "onlyMe"], ["onlyMe", "onlyMe"], ["onlyMe", undefined], ["onlyMe", "everyone"]]) {
    itemReply(api, previous, { createdBy: pointer("Member", "member2") });
    membersReply(api);
    await assert.rejects(updateItem("item1", {
      kind: "task", title: "Private details", visibility: next,
    }), /Only the creator/);
  }
  assert.ok(api.calls.every((call) => call.method === "GET"));
});

test("family members can still edit someone else's shared Item", async (t) => {
  const api = session(t);
  itemReply(api, "everyone", { createdBy: pointer("Member", "member2") });
  membersReply(api);
  itemUpdateReply(api, "everyone", sharedACL);
  assignmentsReply(api, [{ ...assignmentRow(), ACL: sharedACL }]);
  availabilityReply(api, "everyone");

  const item = await updateItem("item1", { kind: "task", title: "Shared edit", visibility: "everyone" });
  assert.equal(item.createdBy, "member2");
  assert.equal(item.visibility, "everyone");
});

test("private Assignment saves protect both new records and unchanged people", async (t) => {
  const api = session(t);
  itemReply(api, "onlyMe");
  membersReply(api);
  assignmentsReply(api, [{ ...assignmentRow(), ACL: sharedACL }]);
  api.reply("POST", "batch", (body) => {
    assert.equal(body.requests.length, 2);
    const [existing, added] = body.requests;
    assert.equal(existing.method, "PUT");
    assert.equal(existing.path, "/parse/classes/Assignment/assignment1");
    assert.deepEqual(existing.body, { ACL: privateACL });
    assert.equal(added.method, "POST");
    assert.deepEqual(added.body, {
      item: pointer("Item", "item1"), member: pointer("Member", "member2"), role: "attending", ACL: privateACL,
    });
    return [{ success: { updatedAt: timestamp } }, { success: saved("assignment2") }];
  });
  assignmentsReply(api, [assignmentRow(), assignmentRow("assignment2", "member2", "attending")]);
  api.reply("GET", "classes/Busy_Block", { results: ["member1", "member2"].map((id, index) => ({
    objectId: "block" + index, family: pointer("Family", "family1"), item: pointer("Item", "item1"),
    member: pointer("Member", id), kind: "task", allDay: false,
    ACL: createBusyBlockACL(members, "member1").toJSON(), createdAt: timestamp,
  })) });
  const rows = await saveAssignments(family, "item1", [responsible, { member: "member2", role: "attending" }]);
  assert.deepEqual(rows.map((row) => row.id), ["assignment1", "assignment2"]);
});

test("an unchanged private selection with correct ACLs makes no writes", async (t) => {
  const api = session(t);
  itemReply(api, "onlyMe");
  membersReply(api);
  assignmentsReply(api, [assignmentRow()]);
  assignmentsReply(api, [assignmentRow()]);
  api.reply("GET", "classes/Busy_Block", { results: [{
    objectId: "block1", family: pointer("Family", "family1"), item: pointer("Item", "item1"),
    member: pointer("Member", "member1"), kind: "task", allDay: false,
    ACL: createBusyBlockACL(members, "member1").toJSON(), createdAt: timestamp,
  }] });
  assert.equal((await saveAssignments(family, "item1", [responsible]))[0].id, "assignment1");
  assert.ok(api.calls.every((call) => call.method === "GET"));
});

test("Assignment services reject private edits by a different linked account", async (t) => {
  const api = session(t);
  itemReply(api, "onlyMe", { createdBy: pointer("Member", "member2") });
  membersReply(api);
  await assert.rejects(saveAssignments(family, "item1", [responsible]), /Only the creator/);
  assert.equal(api.calls.length, 2);
});

for (const includeSharedItem of [true, false]) {
  test(`family sharing preserves private ACLs ${includeSharedItem ? "alongside shared Items" : "when all Items are private"}`, async (t) => {
    const api = session(t);
    const bob = { ...memberRow("child", "bobMember"), name: "Bob", user: pointer("_User", "bob") };
    api.reply("GET", "classes/Member", { results: [memberRow()] });
    api.reply("GET", "classes/_User", { results: [{ objectId: "bob", username: "Bob" }] });
    api.reply("GET", "classes/Member", { results: [memberRow(), bob] });
    api.reply("GET", "classes/Family", { results: [familyRow()] });
    api.reply("GET", "classes/Item", { results: [
      { ...itemRow("privateItem"), visibility: "onlyMe" },
      ...(includeSharedItem ? [itemRow()] : []),
    ] });
    if (includeSharedItem) assignmentsReply(api, [assignmentRow()]);
    api.reply("GET", "classes/Busy_Block", { results: [] });
    api.reply("POST", "batch", (body) => {
      const expected = [
        "/parse/classes/Family/family1", "/parse/classes/Member/member1", "/parse/classes/Member/bobMember",
        ...(includeSharedItem ? ["/parse/classes/Item/item1", "/parse/classes/Assignment/assignment1"] : []),
      ];
      assert.deepEqual(body.requests.map((request) => request.path).sort(), expected.sort());
      for (const request of body.requests) {
        assert.deepEqual(request.body.ACL.bob, request.path.includes("/Item/") || request.path.includes("/Assignment/")
          ? { read: true, write: true } : { read: true });
      }
      return body.requests.map(() => ({ success: { updatedAt: timestamp } }));
    });
    assert.equal((await addMember({ name: "Bob", memberType: "child", username: "Bob" })).id, "bobMember");
    assert.ok(api.calls.every((call) => call.path !== "classes/Item/privateItem"));
  });
}
