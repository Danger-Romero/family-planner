import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import TodayView from "../components/today/TodayView.jsx";
import { saveAssignments } from "../services/assignments/assignmentService.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { addItem, deleteItem, setItemCompleted, updateItem } from "../services/items/itemService.js";
import { createPendingDelete } from "../services/items/pendingDelete.js";
import { planToday } from "../services/planning/today.js";

/**
 * Saves a task or event from the item dialog: a new one (`item` null) or the changes to `item`,
 * then who is responsible and attending. Returns { item, assignments }: the saved item and its
 * assignments. If the people can't be saved, the error carries the saved `item`, so trying again
 * changes that item instead of adding it twice.
 */
async function saveItemToDatabase({ family, member, item, values }) {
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

/** The ids in each section (see planToday) for `memberId`, and the time they were worked out for. */
function layOut(items, assignments, members, memberId, now) {
  const plan = planToday(items, assignments, members, memberId, now);
  const ids = (section) => section.map((item) => item.id);
  return {
    now,
    urgent: ids(plan.urgent),
    mine: ids(plan.mine),
    unassigned: ids(plan.unassigned),
    privateTasks: ids(plan.privateTasks),
    eventsToday: ids(plan.eventsToday),
    eventsTomorrow: ids(plan.eventsTomorrow),
  };
}

/**
 * The Today page: the signed-in member's overview. It loads the family's items, members and
 * assignments, lets planToday (services/planning/today.js) decide what's urgent, which tasks are the
 * member's, which tasks nobody is assigned to, and which events are today and tomorrow, and saves
 * a ticked task and a task or event from the item dialog.
 * TodayView draws it.
 *
 * Deleting from the dialog hides the item at once, and only deletes it from the database when its
 * Undo time is up (see createPendingDelete), or straight away when another item is deleted or the
 * page is left. If that fails, the item shows up again where it was.
 *
 * Which section an item is in is worked out when the page loads, and again after an item is saved
 * from the dialog (it may belong somewhere else now). Not when a task is ticked: a ticked urgent
 * task stays where it is (crossed out) instead of jumping away under your finger.
 *
 * `member` is who is signed in: a new item is created by them.
 */
export default function TodayPage({ family, member }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [savingIds, setSavingIds] = useState([]);
  const [saveError, setSaveError] = useState("");
  // The item waiting for its Undo time to run out, and the items being deleted from the database.
  const [pendingItem, setPendingItem] = useState(null);
  const [deletingIds, setDeletingIds] = useState([]);

  /**
   * Deletes `item` from the database and then from the page. If that fails, the item is shown again
   * with an error. It never throws: the Undo timer doesn't wait for it. The controller below keeps
   * the first render's copy, so it only uses setters.
   */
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
      setSaveError(`Couldn't delete "${item.title}". Try again.`);
    } finally {
      setDeletingIds((ids) => ids.filter((id) => id !== item.id));
    }
  }

  // Made once, so the pending item and its timer last as long as the page.
  const [undoableDelete] = useState(() => createPendingDelete({ commit: commitDelete, onChange: setPendingItem }));
  // Leaving the page finishes a pending delete.
  useEffect(() => {
    return () => {
      undoableDelete.flush();
    };
  }, [undoableDelete]);

  useEffect(() => {
    let active = true;

    async function run() {
      setLoading(true);
      setLoadError("");
      try {
        const loaded = await loadFamilyData(family);
        if (!active) return;
        // Ids, so the items themselves can change (ticked) without moving.
        setData({ ...loaded, ...layOut(loaded.items, loaded.assignments, loaded.members, member?.id, new Date()) });
      } catch (error) {
        if (active) setLoadError(error.message || "Could not load today. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [family, member?.id, reload]);

  function setCompleted(id, completed) {
    setData((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, completed } : item)),
    }));
  }

  async function handleToggle(task, completed) {
    if (task.isPrivatePlaceholder) return;
    setSaveError("");
    setSavingIds((ids) => [...ids, task.id]);
    // Shown at once; taken back if saving fails.
    setCompleted(task.id, completed);
    try {
      await setItemCompleted(task.id, completed);
    } catch (error) {
      setCompleted(task.id, error.item?.completed ?? !completed);
      setSaveError(error.item ? error.message : `Couldn't save "${task.title}". Try again.`);
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== task.id));
    }
  }

  /**
   * Puts an item saved from the dialog on the page, with its `assignments` if they were saved too.
   * The sections are worked out with the new assignments, so a task moves if who's involved changed.
   */
  function showSaved(saved, assignments) {
    setData((current) => {
      const items = current.items.some((item) => item.id === saved.id)
        // The tick shown here wins: a tick may still be on its way to the database.
        ? current.items.map((item) => (item.id === saved.id ? { ...saved, completed: item.completed } : item))
        : [...current.items, saved];
      const nextAssignments = assignments
        ? [...current.assignments.filter((assignment) => assignment.item !== saved.id), ...assignments]
        : current.assignments;
      return {
        ...current,
        items,
        assignments: nextAssignments,
        ...layOut(items, nextAssignments, current.members, member?.id, new Date()),
      };
    });
  }

  function handleDelete(item) {
    setSaveError("");
    undoableDelete.start(item);
  }

  async function handleSaveItem(item, values) {
    try {
      const saved = await saveItemToDatabase({ family, member, item, values });
      showSaved(saved.item, saved.assignments);
    } catch (error) {
      if (error.item) showSaved(error.item);
      throw error;
    }
  }

  if (loading || loadError) {
    return (
      <Box sx={{ maxWidth: 600, mx: "auto", p: 2 }}>
        {loading ? (
          <Typography role="status" variant="bodyMedium">Loading today…</Typography>
        ) : (
          <>
            <Typography role="alert" variant="bodyMedium" sx={{ mb: 2 }}>{loadError}</Typography>
            <Button variant="contained" onClick={() => setReload((count) => count + 1)}>Try again</Button>
          </>
        )}
      </Box>
    );
  }

  const byId = new Map(data.items.map((item) => [item.id, item]));
  // Leaves out the pending item and items being deleted. A deleted item's id can still be in a
  // section until the sections are worked out again.
  const shown = (id) => byId.has(id) && id !== pendingItem?.id && !deletingIds.includes(id);
  const itemsOf = (ids) => ids.filter(shown).map((id) => byId.get(id));
  return (
    <TodayView
      familyName={family.name}
      now={data.now}
      urgent={itemsOf(data.urgent)}
      mine={itemsOf(data.mine)}
      unassigned={itemsOf(data.unassigned)}
      privateTasks={itemsOf(data.privateTasks)}
      eventsToday={itemsOf(data.eventsToday)}
      eventsTomorrow={itemsOf(data.eventsTomorrow)}
      members={data.members}
      assignments={data.assignments}
      memberId={member?.id}
      savingIds={savingIds}
      error={saveError}
      onToggle={handleToggle}
      onSaveItem={handleSaveItem}
      pendingDelete={pendingItem}
      onDeleteItem={handleDelete}
      onUndoDelete={undoableDelete.undo}
      onDeleteNow={undoableDelete.flush}
    />
  );
}
