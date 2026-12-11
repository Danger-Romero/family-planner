import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import MyDayView from "../components/myDay/MyDayView.jsx";
import UpdatesBar from "../components/shared/UpdatesBar.jsx";
import useFamilyPolling from "../hooks/useFamilyPolling.js";
import useTaskCompletion from "../hooks/useTaskCompletion.js";
import useUndoableDelete from "../hooks/useUndoableDelete.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";
import { planMyDay } from "../services/planning/myDay.js";

/** The ids in each section (see planMyDay) for `memberId`, and the time they were worked out for. */
function layOut(items, assignments, members, memberId, now) {
  const plan = planMyDay(items, assignments, members, memberId, now);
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

/** A loaded family dataset with its sections worked out for `memberId`, now. */
function withSections(loaded, memberId) {
  return { ...loaded, ...layOut(loaded.items, loaded.assignments, loaded.members, memberId, new Date()) };
}

/**
 * The My Day page: the signed-in member's overview. It loads the family's items, members and
 * assignments, lets planMyDay (services/planning/myDay.js) decide what's urgent, which tasks are the
 * member's, which tasks nobody is assigned to, and which events are today and tomorrow, and saves
 * a ticked task and a task or event from the item dialog.
 * MyDayView draws it.
 *
 * Deleting from the dialog hides the item at once, and only deletes it from the database when its
 * Undo time is up (see useUndoableDelete), or straight away when another item is deleted or the
 * page is left. If that fails, the item shows up again where it was.
 *
 * Which section an item is in is worked out when the page loads, again after an item is saved
 * from the dialog (it may belong somewhere else now), and when a check finds other members'
 * changes (useFamilyPolling). Not when a task is ticked: a ticked urgent
 * task stays where it is (crossed out) instead of jumping away under your finger.
 *
 * `member` is who is signed in: a new item is created by them.
 */
export default function MyDayPage({ family, member }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [saveError, setSaveError] = useState("");
  const { savingIds, handleToggle } = useTaskCompletion(setData, setSaveError);
  const undoableDelete = useUndoableDelete(setData, setSaveError);
  const { pendingItem, deletingIds } = undoableDelete;
  const polling = useFamilyPolling({
    load: () => loadFamilyData(family),
    data,
    enabled: !loading && !loadError,
    busy: savingIds.length > 0 || deletingIds.length > 0,
    onData: (loaded) => setData(withSections(loaded, member?.id)),
  });

  useEffect(() => {
    let active = true;

    async function run() {
      setLoading(true);
      setLoadError("");
      try {
        const loaded = await loadFamilyData(family);
        if (!active) return;
        // Ids, so the items themselves can change (ticked) without moving.
        setData(withSections(loaded, member?.id));
      } catch (error) {
        if (active) setLoadError(error.message || "Could not load My Day. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [family, member?.id, reload]);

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
          <Typography role="status" variant="bodyMedium">Loading My Day…</Typography>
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
    <>
      <MyDayView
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
        onDeleteItem={undoableDelete.start}
        onUndoDelete={undoableDelete.undo}
        onDeleteNow={undoableDelete.flush}
      />
      <UpdatesBar
        paused={polling.paused}
        error={polling.pollError}
        hidden={Boolean(pendingItem)}
        onUpdate={polling.resume}
        // Where the undo message goes: above the "+".
        bottom={88}
      />
    </>
  );
}
