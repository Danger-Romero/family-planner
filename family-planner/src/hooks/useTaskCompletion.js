import { useState } from "react";
import { setItemCompleted } from "../services/items/itemService.js";

/** Shares completion saving for pages whose data contains an `items` array. */
export default function useTaskCompletion(setData, setSaveError) {
  const [savingIds, setSavingIds] = useState([]);

  function setCompleted(id, completed) {
    setData((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === id ? { ...item, completed } : item,
      ),
    }));
  }

  async function handleToggle(task, completed) {
    if (task.isPrivatePlaceholder) return;
    setSaveError("");
    setSavingIds((ids) => [...ids, task.id]);
    // Show the tick immediately, and take it back if saving fails.
    setCompleted(task.id, completed);
    try {
      await setItemCompleted(task.id, completed);
    } catch (error) {
      setCompleted(task.id, error.item?.completed ?? !completed);
      setSaveError(
        error.item
          ? error.message
          : `Couldn't save "${task.title}". Try again.`,
      );
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== task.id));
    }
  }

  return { savingIds, handleToggle };
}
