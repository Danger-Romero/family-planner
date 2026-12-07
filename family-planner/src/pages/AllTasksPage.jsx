import { useEffect, useRef, useState } from "react";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MemberAvatar from "../components/family/MemberAvatar.jsx";
import ItemDeleteSnackbar from "../components/items/ItemDeleteSnackbar.jsx";
import ItemDialog from "../components/items/ItemDialog.jsx";
import { Section } from "../components/today/TodaySections.jsx";
import useTaskCompletion from "../hooks/useTaskCompletion.js";
import useUndoableDelete from "../hooks/useUndoableDelete.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";
import { byDue } from "../services/planning/today.js";

const memberFilterButtonSx = (selected) => ({
  flexDirection: "column", gap: 0.75, p: 1, borderRadius: 2,
  minWidth: 64, maxWidth: 112, flexShrink: 0,
  color: selected ? "primary.main" : "text.secondary",
  bgcolor: selected ? "action.selected" : "transparent",
  "&:hover": { bgcolor: "action.hover" },
  "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
});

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
        <Stack
          direction="row"
          role="group"
          aria-label="Filter tasks by family member"
          sx={{ alignItems: "center", gap: 1, overflowX: "auto", p: 0.5, mb: 2 }}
        >
          <ButtonBase
            aria-pressed={selectedMemberIds === null}
            onClick={() => setSelectedMemberIds(null)}
            sx={memberFilterButtonSx(selectedMemberIds === null)}
          >
            <Avatar
              variant={selectedMemberIds === null ? "circular" : "outlined"}
              aria-hidden="true"
              sx={{ width: 40, height: 40 }}
            >
              <GroupsOutlined />
            </Avatar>
            <Typography component="span" variant="labelMedium" noWrap sx={{ maxWidth: "100%" }}>
              All
            </Typography>
          </ButtonBase>
          {taskData.members.map((familyMember) => {
            const selected = selectedMemberIds === null || selectedMemberIds.includes(familyMember.id);
            return (
              <ButtonBase
                key={familyMember.id}
                aria-pressed={selected}
                onClick={() => handleMemberClick(familyMember.id)}
                sx={memberFilterButtonSx(selected)}
              >
                <MemberAvatar
                  member={familyMember}
                  variant={selected ? "circular" : "outlined"}
                  aria-hidden="true"
                  sx={{ width: 40, height: 40 }}
                />
                <Typography component="span" variant="labelMedium" noWrap sx={{ maxWidth: "100%" }}>
                  {familyMember.name}
                </Typography>
              </ButtonBase>
            );
          })}
        </Stack>
      )}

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
