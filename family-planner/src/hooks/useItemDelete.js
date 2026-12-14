import { useState } from "react";
import { deleteItem } from "../services/items/itemService.js";

/** Shares immediate deletion for pages whose data contains items and assignments. */
export default function useItemDelete(setData, setError) {
  const [deletingIds, setDeletingIds] = useState([]);

  async function handleDelete(item) {
    setError("");
    setDeletingIds((ids) => [...ids, item.id]);
    try {
      await deleteItem(item.id);
      setData((current) => ({
        ...current,
        items: current.items.filter((other) => other.id !== item.id),
        assignments: current.assignments.filter((assignment) => assignment.item !== item.id),
      }));
    } catch {
      setError(`Couldn't delete "${item.title}". Try again.`);
    } finally {
      setDeletingIds((ids) => ids.filter((id) => id !== item.id));
    }
  }

  return { deletingIds, handleDelete };
}
