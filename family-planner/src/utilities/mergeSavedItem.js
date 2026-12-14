/**
 * Applies a saved item (new or edited) and, when provided, its saved assignments to the page's data.
 * A new item is added at the end.
 */
export function mergeSavedItem(current, saved, assignments) {
  const isNew = !current.items.some((item) => item.id === saved.id);
  return {
    ...current,
    items: isNew
      ? [...current.items, saved]
      // Keep the displayed tick: its save may still be in progress when the editor saves.
      : current.items.map((item) =>
          item.id === saved.id ? { ...saved, completed: item.completed } : item,
        ),
    assignments: assignments
      ? [
          ...current.assignments.filter(
            (assignment) => assignment.item !== saved.id,
          ),
          ...assignments,
        ]
      : current.assignments,
  };
}
