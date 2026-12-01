import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { fullDate } from "../../services/today.js";
import { barHeight } from "../NavigationBar.jsx";
import ItemDialog from "./ItemDialog.jsx";
import TodaySections from "./TodaySections.jsx";

/**
 * The Today page as it looks: the header, the Urgent, Schedule and Anytime sections and the "+".
 * It draws what it's given; TodayPage loads and saves the data and planToday (services/today.js)
 * decides what goes where. `savingIds` are tasks whose tick is being saved; `onToggle(task, done)`
 * is called when a task is ticked or unticked.
 *
 * The "+" opens the item dialog to add a task or an event, and tapping a task card opens it with
 * that task. Saving calls `onSaveItem(item, values)` (`item` is null for a new one) and closes the
 * dialog once that's done. If it throws, the dialog shows the error and stays open. An error with
 * an `item` means that item was saved after all (a new one, without its people), so the dialog goes
 * on editing it instead of adding it again. `memberId` is who is signed in.
 */
export default function TodayView({
  familyName, now, urgent, schedule, anytime = [], members, assignments, memberId, savingIds = [], error = "",
  onToggle, onSaveItem,
}) {
  // A new key each time it opens, so its fields start from the item again.
  const [dialog, setDialog] = useState({ key: 0, open: false, item: null });
  const openDialog = (item) => setDialog(({ key }) => ({ key: key + 1, open: true, item }));
  // Keeps the item while the dialog fades out.
  const closeDialog = () => setDialog((current) => ({ ...current, open: false }));

  async function saveItem(values) {
    try {
      await onSaveItem(dialog.item, values);
      closeDialog();
    } catch (failure) {
      if (failure.item) setDialog((current) => ({ ...current, item: failure.item }));
      throw failure;
    }
  }

  return (
    // The bottom padding keeps the last card clear of the "+".
    <Box sx={{ maxWidth: 600, mx: "auto", px: 2, pt: 2, pb: 11 }}>
      <Box component="header" sx={{ mb: 2 }}>
        <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
          {familyName}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="headlineMedium" component="h1">
            Today
          </Typography>
          <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
            {fullDate(now)}
          </Typography>
        </Stack>
      </Box>

      {error && (
        <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main", mb: 2 }}>
          {error}
        </Typography>
      )}

      <TodaySections
        now={now}
        urgent={urgent}
        schedule={schedule}
        anytime={anytime}
        members={members}
        assignments={assignments}
        savingIds={savingIds}
        onToggle={onToggle}
        onEdit={openDialog}
      />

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
      />
    </Box>
  );
}
