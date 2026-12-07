import { useEffect, useState } from "react";
import { deleteItem } from "../services/items/itemService.js";
import { createPendingDelete } from "../services/items/pendingDelete.js";

/**
 * The page's pending delete and timer. Both arguments are React state setters: the data has
 * `items` and `assignments`, and the error is a message. Setters stay valid for the timer's lifetime.
 */
export default function useUndoableDelete(setData, setError) {
  const [pendingItem, setPendingItem] = useState(null);
  const [deletingIds, setDeletingIds] = useState([]);

  async function commitDelete(item) {
    setDeletingIds((ids) => [...ids, item.id]);
    try {
      await deleteItem(item.id);
      setData((current) => ({
        ...current,
        items: current.items.filter((other) => other.id !== item.id),
        assignments: current.assignments.filter((assignment) => assignment.item !== item.id),
      }));
    } catch {
      // The timer does not await this call, so failures are shown on the page rather than thrown.
      setError(`Couldn't delete "${item.title}". Try again.`);
    } finally {
      setDeletingIds((ids) => ids.filter((id) => id !== item.id));
    }
  }

  const [controller] = useState(() => createPendingDelete({ commit: commitDelete, onChange: setPendingItem }));
  useEffect(() => {
    return () => {
      controller.flush();
    };
  }, [controller]);

  function handleDelete(item) {
    setError("");
    controller.start(item);
  }

  return { pendingItem, deletingIds, start: handleDelete, undo: controller.undo, flush: controller.flush };
}
