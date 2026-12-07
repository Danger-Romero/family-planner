import { saveAssignments } from "../assignments/assignmentService.js";
import { addItem, updateItem } from "./itemService.js";

/**
 * Saves a task or event, then its people. A partial failure carries the saved item, so retrying
 * edits that item instead of creating it again.
 */
export async function saveItemToDatabase({ family, member, item, values }) {
  const { assignments, ...fields } = values;
  const saved = item ? await updateItem(item.id, fields) : await addItem(family, member, fields);
  try {
    return { item: saved, assignments: await saveAssignments(family, saved.id, assignments) };
  } catch (cause) {
    const error = new Error(`"${saved.title}" was saved, but its people or shared availability could not be fully updated. Try again.`, { cause });
    error.item = saved;
    throw error;
  }
}
