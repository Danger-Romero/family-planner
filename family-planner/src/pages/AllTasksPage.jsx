import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ItemDeleteSnackbar from "../components/items/ItemDeleteSnackbar.jsx";
import ItemDialog from "../components/items/ItemDialog.jsx";
import { Section } from "../components/today/TodaySections.jsx";
import useUndoableDelete from "../hooks/useUndoableDelete.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { setItemCompleted } from "../services/items/itemService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";
import { byDue } from "../services/planning/today.js";

export default function AllTasksPage({ family, member }) {
  const [taskData, setTaskData] = useState({
    items: [],
    members: [],
    assignments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now] = useState(() => new Date());
  const [saveError, setSaveError] = useState("");
  const [savingIds, setSavingIds] = useState([]);
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });
  const headingRef = useRef(null);
  const undoableDelete = useUndoableDelete(setTaskData, setSaveError);
  const { pendingItem, deletingIds } = undoableDelete;

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const loaded = await loadFamilyData(family);

        if (active) setTaskData(loaded);
      } catch (error) {
        if (active) {
          setError(error.message || "Could not load tasks");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [family]);

  function setCompleted(id, completed) {
    setTaskData((current) => ({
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

  function handleEdit(item) {
    if (item.isPrivatePlaceholder) return;
    // A new key resets the form's fields, even when reopening the same task.
    setDialog((current) => ({ key: current.key + 1, open: true, item }));
  }

  function handleClose() {
    // Keep the item while the dialog fades out.
    setDialog((current) => ({ ...current, open: false }));
  }

  function showSaved(saved, assignments) {
    setTaskData((current) => ({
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
    }));
  }

  async function handleSave(values) {
    try {
      const saved = await saveItemToDatabase({
        family,
        member,
        item: dialog.item,
        values,
      });
      showSaved(saved.item, saved.assignments);
      handleClose();
    } catch (failure) {
      if (failure.item) {
        showSaved(failure.item);
        setDialog((current) => ({ ...current, item: failure.item }));
      }
      // ItemDialog shows the error and keeps the entered fields for retrying.
      throw failure;
    }
  }

  function handleDelete() {
    if (!dialog.open) return;
    handleClose();
    undoableDelete.start(dialog.item);
  }

  const tasks = taskData.items
    .filter((item) =>
      item.kind === "task" &&
      item.id !== pendingItem?.id &&
      !deletingIds.includes(item.id),
    )
    .sort(byDue);

  function handleDialogExited() {
    if (!tasks.some((task) => task.id === dialog.item?.id)) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }

  return (
    <Box sx={{ maxWidth: 600, mx: "auto", p: 2 }}>
      <Typography
        component="h1"
        variant="headlineMedium"
        ref={headingRef}
        tabIndex={-1}
        sx={{ mb: 2 }}
      >
        All tasks
      </Typography>

      <ItemDeleteSnackbar
        pendingDelete={pendingItem}
        onUndo={undoableDelete.undo}
        onDeleteNow={undoableDelete.flush}
        headingRef={headingRef}
        dialogOpen={dialog.open}
      />

      {saveError && <Typography role="alert">{saveError}</Typography>}

      {loading ? (
        <Typography role="status">Loading tasks</Typography>
      ) : error ? (
        <Typography role="alert">{error}</Typography>
      ) : (
        <Section
          title="Family tasks"
          items={tasks}
          empty="No tasks right now."
          cards={{
            now,
            members: taskData.members,
            assignments: taskData.assignments,
            savingIds,
            onToggle: handleToggle,
            onEdit: handleEdit,
          }}
        />
      )}

      <ItemDialog
        key={dialog.key}
        open={dialog.open}
        item={dialog.item}
        members={taskData.members}
        assignments={dialog.item
          ? taskData.assignments.filter(
              (assignment) => assignment.item === dialog.item.id,
            )
          : []}
        memberId={member?.id}
        onSave={handleSave}
        onClose={handleClose}
        onDelete={dialog.item ? handleDelete : undefined}
        onExited={handleDialogExited}
      />
    </Box>
  );
}
