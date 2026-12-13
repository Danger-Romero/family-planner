import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CalendarDateSelector from "../components/calendar/CalendarDateSelector.jsx";
import CalendarTaskList from "../components/calendar/CalendarTaskList.jsx";
import FamilyDayCalendar from "../components/calendar/FamilyDayCalendar.jsx";
import ItemDialog from "../components/items/ItemDialog.jsx";
import AddItemFab, { fabClearance } from "../components/shared/AddItemFab.jsx";
import UpdatesBar from "../components/shared/UpdatesBar.jsx";
import useFamilyPolling from "../hooks/useFamilyPolling.js";
import useLoadingFromDB from "../hooks/useLoadingFromDB.js";
import useTaskCompletion from "../hooks/useTaskCompletion.js";
import useItemDelete from "../hooks/useItemDelete.js";
import {
  buildMemberCalendars,
  isOnDate,
} from "../services/planning/calendar.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { saveItemToDatabase } from "../services/items/saveItemToDatabase.js";
import { mergeSavedItem } from "../utilities/mergeSavedItem.js";

export default function CalendarPage({ family, member }) {
  // State without a setter: the days are fixed when the page opens. A plain const would be
  // recomputed on every render and shift after midnight while selectedDate stayed behind.
  const [days] = useState(() =>
    Array.from({ length: 4 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + index);
      return date;
    }),
  );

  const [selectedDate, setSelectedDate] = useState(() => days[0]);
  const {
    dbObject: calendarData,
    setDbObject: setCalendarData,
    loading,
    error,
    reload,
  } = useLoadingFromDB(() => loadFamilyData(family), [family.id], {
    initial: { items: [], members: [], assignments: [] },
    fallbackError: "Could not load the calendar.",
  });
  const [saveError, setSaveError] = useState("");
  const { savingIds, handleToggle } = useTaskCompletion(setCalendarData, setSaveError);
  const { deletingIds, handleDelete: handleDeleteItem } = useItemDelete(setCalendarData, setSaveError);
  const polling = useFamilyPolling({
    load: () => loadFamilyData(family),
    data: calendarData,
    enabled: !loading && !error,
    busy: savingIds.length > 0 || deletingIds.length > 0,
    onData: setCalendarData,
  });
  const headingRef = useRef(null);
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });

  function handleEdit(item) {
    if (item.isPrivatePlaceholder) return;
    // A new key resets the form's fields, even when reopening the same item.
    setDialog((current) => ({ key: current.key + 1, open: true, item }));
  }

  function handleAdd() {
    setDialog((current) => ({ key: current.key + 1, open: true, item: null }));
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
    setCalendarData((current) => mergeSavedItem(current, saved, assignments));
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
    handleDeleteItem(dialog.item);
  }

  const visibleItems = calendarData.items.filter(
    (item) => !deletingIds.includes(item.id),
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
    // After adding an item, the focus goes back to the "+".
    if (dialog.item && !visibleTasks.some((task) => task.id === dialog.item.id)) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }

  return (
    // The same centred column as the other pages. Its padding is the space above the heading; the
    // bottom padding keeps the last task clear of the "+".
    <Box sx={{ maxWidth: 600, mx: "auto", p: 2, pb: `${fabClearance}px` }}>
      <Typography
        component="h1"
        variant="headlineMedium"
        ref={headingRef}
        tabIndex={-1}
        sx={{ mb: 1 }}
      >
        Calendar
      </Typography>

      <UpdatesBar
        paused={polling.paused}
        error={polling.pollError}
        onUpdate={polling.resume}
        // Above the "+".
        bottom={fabClearance}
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
            onClick={reload}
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

      {!loading && !error && <AddItemFab onClick={handleAdd} />}

      <ItemDialog
        key={dialog.key}
        open={dialog.open}
        item={dialog.item}
        // A new item starts as an event on the day being looked at.
        newItemValues={{ kind: "event", date: selectedDate }}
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
    </Box>
  );
}
