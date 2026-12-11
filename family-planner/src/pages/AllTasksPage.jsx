import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import MemberTaskFilter from "../components/items/MemberTaskFilter.jsx";
import ItemDeleteSnackbar from "../components/items/ItemDeleteSnackbar.jsx";
import ItemDialog from "../components/items/ItemDialog.jsx";
import { Section } from "../components/items/Section.jsx";
import UpdatesBar from "../components/shared/UpdatesBar.jsx";
import useFamilyPolling from "../hooks/useFamilyPolling.js";
import useTaskCompletion from "../hooks/useTaskCompletion.js";
import useUndoableDelete from "../hooks/useUndoableDelete.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";
import { byDue } from "../services/planning/myDay.js";
import { mergeSavedItem } from "../utilities/mergeSavedItem.js";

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
  // null means everyone; an array means only those members' tasks.
  const [selectedMemberIds, setSelectedMemberIds] = useState(null);
  const { savingIds, handleToggle } = useTaskCompletion(setTaskData, setSaveError);
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });
  const headingRef = useRef(null);
  const undoableDelete = useUndoableDelete(setTaskData, setSaveError);
  const { pendingItem, deletingIds } = undoableDelete;
  const polling = useFamilyPolling({
    load: () => loadFamilyData(family),
    data: taskData,
    enabled: !loading && !error,
    busy: savingIds.length > 0 || deletingIds.length > 0,
    onData: setTaskData,
  });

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
    setTaskData((current) => mergeSavedItem(current, saved, assignments));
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

  function handleMemberClick(memberId) {
    setSelectedMemberIds((current) => {
      if (current === null) return [memberId];
      const next = current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId];
      return next.length > 0 ? next : null;
    });
  }

  function matchesSelectedMembers(task) {
    if (selectedMemberIds === null) return true;
    if (task.isPrivatePlaceholder) {
      return (task.memberIds ?? []).some((id) => selectedMemberIds.includes(id));
    }
    return taskData.assignments.some((assignment) =>
      assignment.item === task.id && selectedMemberIds.includes(assignment.member),
    );
  }

  const tasks = taskData.items
    .filter((item) =>
      item.kind === "task" &&
      item.id !== pendingItem?.id &&
      !deletingIds.includes(item.id) &&
      matchesSelectedMembers(item),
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

      {!loading && !error && (
        <MemberTaskFilter
          members={taskData.members}
          selectedMemberIds={selectedMemberIds}
          onSelectAll={() => setSelectedMemberIds(null)}
          onSelectMember={handleMemberClick}
        />
      )}

      <ItemDeleteSnackbar
        pendingDelete={pendingItem}
        onUndo={undoableDelete.undo}
        onDeleteNow={undoableDelete.flush}
        headingRef={headingRef}
        dialogOpen={dialog.open}
      />

      <UpdatesBar
        paused={polling.paused}
        error={polling.pollError}
        hidden={Boolean(pendingItem)}
        onUpdate={polling.resume}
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
          empty={selectedMemberIds === null ? "No tasks right now." : "No tasks for the selected members."}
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
