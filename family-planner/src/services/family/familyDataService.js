import { loadAssignments } from "../assignments/assignmentService.js";
import { loadItems } from "../items/itemService.js";
import { loadMembers } from "./memberService.js";
import { loadBusyBlocks, mergeBusyBlocks } from "../items/busyBlockService.js";

/** One family dataset for views that show both items and their people. */
export async function loadFamilyData(family, options = {}) {
  const [items, members, blocks] = await Promise.all([
    loadItems(family), loadMembers(family), loadBusyBlocks(family),
  ]);
  const shownItems = mergeBusyBlocks(items, blocks, options);
  const detailedItems = shownItems.filter((item) => !item.isPrivatePlaceholder);
  return { items: shownItems, members, assignments: await loadAssignments(detailedItems) };
}
