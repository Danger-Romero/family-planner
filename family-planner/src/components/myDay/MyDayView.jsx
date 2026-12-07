import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef, useState } from "react";
import { fullDate, startOfNextDay } from "../../services/planning/myDay.js";
import { barHeight } from "../layout/NavigationBar.jsx";
import ItemDialog from "../items/ItemDialog.jsx";
import ItemDeleteSnackbar from "../items/ItemDeleteSnackbar.jsx";
import { Section } from "../items/Section.jsx";

/**
 * The My Day page as it looks: the header, the Urgent, My tasks, Not assigned, Events today and
 * Events tomorrow sections, the "+" and the Undo snackbar.
 * It draws what it's given; MyDayPage loads and saves the data and planMyDay (services/planning/myDay.js)
 * decides what goes where. `savingIds` are tasks whose tick is being saved; `onToggle(task, done)`
 * is called when a task is ticked or unticked.
 *
 * The "+" opens the item dialog to add a task or an event, and tapping a card opens it with that
 * task or event. Saving calls `onSaveItem(item, values)` (`item` is null for a new one) and closes
 * the dialog once that's done. If it throws, the dialog shows the error and stays open. An error with
 * an `item` means that item was saved after all (a new one, without its people), so the dialog goes
 * on editing it instead of adding it again. `memberId` is who is signed in.
 *
 * Delete in the dialog closes it and calls `onDeleteItem(item)`. While `pendingDelete` (an item, or
 * null) is set, a snackbar says it was deleted: Undo calls `onUndoDelete()`, and Escape calls
 * `onDeleteNow()`. The page hides that item and decides when it's really deleted.
 */
export default function MyDayView({
  familyName, now, urgent, mine, unassigned = [], privateTasks = [], eventsToday, eventsTomorrow = [], members, assignments, memberId,
  savingIds = [], error = "", onToggle, onSaveItem, pendingDelete = null, onDeleteItem, onUndoDelete, onDeleteNow,
}) {
  // A new key each time it opens, so its fields start from the item again.
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });
  const openDialog = (item) => {
    if (!item?.isPrivatePlaceholder) setDialog(({ key }) => ({ key: key + 1, open: true, item }));
  };
  // Keeps the item while the dialog fades out.
  const closeDialog = () => setDialog((current) => ({ ...current, open: false }));
  const headingRef = useRef(null);

  async function saveItem(values) {
    try {
      await onSaveItem(dialog.item, values);
      closeDialog();
    } catch (failure) {
      if (failure.item) setDialog((current) => ({ ...current, item: failure.item }));
      throw failure;
    }
  }

  function deleteFromDialog() {
    // Delete can still be tapped while the dialog fades out; the item is already pending then.
    if (!dialog.open) return;
    setDialog((current) => ({ ...current, open: false, deleted: true }));
    onDeleteItem(dialog.item);
  }

  // What every card gets (see Section). Tomorrow's events also get the day they're listed under.
  const cards = { now, members, assignments, savingIds, onToggle, onEdit: openDialog };

  return (
    // The bottom padding keeps the last card clear of the "+".
    <Box sx={{ maxWidth: 600, mx: "auto", px: 2, pt: 2, pb: 11 }}>
      <Box component="header" sx={{ mb: 2 }}>
        <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
          {familyName}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          {/* Focusable, so the focus can move here after Delete and Undo. */}
          <Typography ref={headingRef} tabIndex={-1} variant="headlineMedium" component="h1" sx={{ outline: "none" }}>
            My Day
          </Typography>
          <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
            {fullDate(now)}
          </Typography>
        </Stack>
      </Box>

      {/* Right after the heading: after Delete the focus is on the heading, so Tab reaches Undo next. */}
      <ItemDeleteSnackbar
        pendingDelete={pendingDelete}
        onUndo={onUndoDelete}
        onDeleteNow={onDeleteNow}
        headingRef={headingRef}
        dialogOpen={dialog.open}
        // Above the "+" (56px high, 16px above the navigation bar), with 16px between them.
        bottom={88}
      />

      {error && (
        <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main", mb: 2 }}>
          {error}
        </Typography>
      )}

      <Section title="Urgent" items={urgent} cards={{ ...cards, urgent: true }} />
      <Section title="My tasks" items={mine} cards={cards} empty="Nothing for you right now." />
      <Section title="Not assigned" items={unassigned} cards={cards} />
      <Section title="Private tasks" items={privateTasks} cards={cards} />
      <Section title="Events today" items={eventsToday} cards={cards} empty="No events today." />
      <Section title="Events tomorrow" items={eventsTomorrow} cards={{ ...cards, day: startOfNextDay(now) }} />


      <Fab
        aria-label="New task or event"
        onClick={() => openDialog(null)}
        sx={{ position: "fixed", right: 16, bottom: `calc(${barHeight}px + env(safe-area-inset-bottom) + 16px)` }}
      >
        <AddIcon />
      </Fab>

      <ItemDialog
        key={dialog.key}
        open={dialog.open}
        item={dialog.item}
        members={members}
        assignments={dialog.item ? assignments.filter((assignment) => assignment.item === dialog.item.id) : []}
        memberId={memberId}
        onSave={saveItem}
        onClose={closeDialog}
        onDelete={dialog.item ? deleteFromDialog : undefined}
        // The card the focus would go back to is gone after Delete, so it goes to the heading. Once
        // the dialog has faded out: until then, the page is hidden from screen readers.
        onExited={dialog.deleted ? () => headingRef.current?.focus({ preventScroll: true }) : undefined}
      />
    </Box>
  );
}
