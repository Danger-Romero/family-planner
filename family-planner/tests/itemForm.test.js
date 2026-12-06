import assert from "node:assert/strict";
import test from "node:test";
import { withRole } from "../src/utilities/itemForm.js";

test("withRole gives the members with one role, in family order", () => {
  const members = [{ id: "t", name: "Theo" }, { id: "a", name: "Anna" }, { id: "e", name: "Ella" }];
  const roles = { t: "attending", a: "responsible", e: "attending" };
  assert.deepEqual(withRole(members, roles, "attending").map((member) => member.id), ["t", "e"]);
  assert.deepEqual(withRole(members, roles, "responsible").map((member) => member.id), ["a"]);
  assert.deepEqual(withRole(members, {}, "attending"), []);
});
