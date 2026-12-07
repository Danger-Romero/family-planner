import { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CalendarDateSelector from "../components/calendar/CalendarDateSelector.jsx";
import CalendarTaskList from "../components/calendar/CalendarTaskList.jsx";
import FamilyDayCalendar from "../components/calendar/FamilyDayCalendar.jsx";
import ItemDeleteSnackbar from "../components/items/ItemDeleteSnackbar.jsx";
import ItemDialog from "../components/items/ItemDialog.jsx";
import useUndoableDelete from "../hooks/useUndoableDelete.js";
import {
  buildMemberCalendars,
  isOnDate,
} from "../services/planning/calendar.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { setItemCompleted } from "../services/items/itemService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";

export default function CalendarPage({ family, member }) {
  const [days] = useState(() =>
    Array.from({ length: 4 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + index);
      return date;
    }),
  );

  const [selectedDate, setSelectedDate] = useState(() => days[0]);
  const [calendarData, setCalendarData] = useState({
    items: [],
    members: [],
    assignments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [saveError, setSaveError] = useState("");
  const [savingIds, setSavingIds] = useState([]);
  const undoableDelete = useUndoableDelete(setCalendarData, setSaveError);
  const { pendingItem, deletingIds } = undoableDelete;
  const headingRef = useRef(null);
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const loadedCalendarData = await loadFamilyData(family);

        if (active) setCalendarData(loadedCalendarData);
      } catch (error) {
        if (active) {
          setError(error.message || "Could not load the calendar.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [family, reload]);

  function setCompleted(id, completed) {
    setCalendarData((current) => ({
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
    // A new key resets the form's fields, even when reopening the same item.
    setDialog((current) => ({ key: current.key + 1, open: true, item }));
  }

  function handleEditEvent(eventId) {
    // Calendar tiles only contain display fields; the editor needs the original item.
    const event = calendarData.items.find(
      (item) => item.id === eventId && item.kind === "event",
    );
    if (event) handleEdit(event);
  }

  function handleClose() {
    // Keep the item while the dialog fades out.
    setDialog((current) => ({ ...current, open: false }));
  }

  function showSaved(saved, assignments) {
    setCalendarData((current) => ({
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

  const visibleItems = calendarData.items.filter(
    (item) => item.id !== pendingItem?.id && !deletingIds.includes(item.id),
  );
  const visibleTasks = visibleItems
    .filter((item) => item.kind === "task" && isOnDate(item, selectedDate))
    .sort((first, second) => first.dueAt - second.dueAt);

  const memberCalendars = buildMemberCalendars(
    { ...calendarData, items: visibleItems },
    selectedDate,
  );

  function handleDialogExited() {
    // An event's Go to event button is gone; a task card can disappear after deleting or moving it.
    if (!visibleTasks.some((task) => task.id === dialog.item?.id)) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }

  return (
    <>
      <Typography
        component="h1"
        variant="headlineMedium"
        ref={headingRef}
        tabIndex={-1}
        sx={{ mt: 2, mb: 1 }}
      >
        Calendar
      </Typography>

      <ItemDeleteSnackbar
        pendingDelete={pendingItem}
        onUndo={undoableDelete.undo}
        onDeleteNow={undoableDelete.flush}
        headingRef={headingRef}
        dialogOpen={dialog.open}
      />

      {saveError && <p role="alert">{saveError}</p>}

      <CalendarDateSelector
        days={days}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
      />

      <Typography component="h2" variant="titleLarge" sx={{ mt: 3, mb: 1 }}>
        {selectedDate.toLocaleDateString(undefined, {
          dateStyle: "full",
        })}
      </Typography>

      {loading ? (
        <p role="status">Loading the calendar...</p>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <Button
            type="button"
            variant="outlined"
            onClick={() => setReload((current) => current + 1)}
          >
            Try again
          </Button>
        </>
      ) : (
        <>
          <section>
            <Typography
              component="h3"
              variant="titleMedium"
              sx={{ mt: 2, mb: 1 }}
            >
              Events
            </Typography>

            {memberCalendars.length === 0 ? (
              <p>No family members to show.</p>
            ) : (
              <FamilyDayCalendar
                key={selectedDate.getTime()}
                calendars={memberCalendars}
                selectedDate={selectedDate}
                onEditEvent={handleEditEvent}
              />
            )}
          </section>

          <CalendarTaskList
            tasks={visibleTasks}
            members={calendarData.members}
            assignments={calendarData.assignments}
            selectedDate={selectedDate}
            savingIds={savingIds}
            onToggle={handleToggle}
            onEdit={handleEdit}
          />
        </>
      )}

      <ItemDialog
        key={dialog.key}
        open={dialog.open}
        item={dialog.item}
        members={calendarData.members}
        assignments={
          dialog.item
            ? calendarData.assignments.filter(
                (assignment) => assignment.item === dialog.item.id,
              )
            : []
        }
        memberId={member?.id}
        onSave={handleSave}
        onClose={handleClose}
        onDelete={dialog.item ? handleDelete : undefined}
        onExited={handleDialogExited}
      />
    </>
  );
}
