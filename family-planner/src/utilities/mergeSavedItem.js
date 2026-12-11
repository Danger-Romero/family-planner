/** Applies an edited item and, when provided, its saved assignments to the page's data. */
export function mergeSavedItem(current, saved, assignments) {
  return {
    ...current,
    // Keep the displayed tick: its save may still be in progress when the editor saves.
    items: current.items.map((item) =>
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
