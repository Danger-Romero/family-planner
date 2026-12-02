import { loadAssignments } from "../assignments/assignmentService.js";
import { loadItems } from "../items/itemService.js";
import { loadMembers } from "./memberService.js";

/** One family dataset for views that show both items and their people. */
export async function loadFamilyData(family) {
  const [items, members] = await Promise.all([loadItems(family), loadMembers(family)]);
  return { items, members, assignments: await loadAssignments(items) };
}
