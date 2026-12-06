import ChevronLeft from "@mui/icons-material/ChevronLeft";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useId, useRef, useState } from "react";
import useItemForm from "../../hooks/useItemForm.js";
import PeoplePicker from "../assignments/PeoplePicker.jsx";
import DialogTopBar from "../DialogTopBar.jsx";

/**
 * Adding a task or an event, and changing a task or an event: the wireframe's "New task / event" screen, with
 * "Who is involved?" as a second view. Full screen on a phone, a dialog on larger screens.
 *
 * - The main view: Task or Event (only when adding), the title, when (a task's date and deadline,
 *   or an event's date, start and end, or all day), "Mark as important" (tasks), a People row
 *   that opens the second view, and Delete (when changing an item and given `onDelete`). An event
 *   that runs over more than one day only shows its times, and keeps them (see fitsItemForm).
 * - "Who is involved?": each member is not involved, responsible or attending. Done keeps the
 *   changes, Back (and Escape) drops them.
 *
 * `item` is the task or event to change (null to add one), `assignments` its { member, role }
 * pairs, and `memberId` who is signed in. The fields start from `item` when the dialog is mounted,
 * so give it a new `key` each time it opens.
 *
 * Saving calls `onSave(values)` with the values from readItemForm (services/planning/today.js): a task's
 * { kind, title, dueAt, manuallyUrgent, assignments } or an event's { kind, title, startsAt,
 * endsAt, allDay, assignments }. The dialog waits for it, and if it throws, shows the error and
 * stays open. Closing it is up to the parent (`onClose`, and after a save).
 *
 * Delete calls `onDelete()`, and closing is up to the parent here too. `onExited()` is called once
 * the dialog has closed and faded out.
 */
export default function ItemDialog({
  open, item = null, members = [], assignments = [], memberId, onSave, onClose, onDelete, onExited,
}) {
  const titleId = useId();
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down("sm"), { noSsr: true });

  const form = useItemForm({ item, assignments, memberId, onSave });
  const {
    kind, changeKind, title, setTitle, heading, isTask, keptTimes, important, setImportant, visibility,
    setVisibility, canChangePrivacy, roles, setRoles, saving, error, handleSubmit,
  } = form;

  // "Who is involved?" edits a copy of `roles`, kept with Done.
  const [picking, setPicking] = useState(null);
  const peopleTitleRef = useRef(null);
  const peopleRowRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    // Move the focus with the view (not when the dialog opens).
    if (!moved.current) return;
    (picking ? peopleTitleRef : peopleRowRef).current?.focus();
  }, [picking]);
  const showPicker = (next) => {
    moved.current = true;
    setPicking(next);
  };

  const mainView = (
    <>
      <DialogTopBar
        titleId={titleId}
        title={heading}
        start={<Button variant="text" onClick={onClose} disabled={saving}>Cancel</Button>}
        // Save and Done have their own keys: otherwise React reuses Done as this submit button, and Done saves too.
        end={<Button key="save" type="submit" variant="contained" disabled={saving || !title.trim()}>Save</Button>}
      />
      <DialogContent sx={{ px: 2.5, pt: 2, pb: 4 }}>
      </DialogContent>
    </>
  );

  const peopleView = picking && (
    <>
      <DialogTopBar
        titleId={titleId}
        titleRef={peopleTitleRef}
        title="Who is involved?"
        start={
          <Button variant="text" startIcon={<ChevronLeft />} onClick={() => showPicker(null)}>
            Back
          </Button>
        }
        end={
          <Button
            key="done"
            variant="contained"
            onClick={() => {
              setRoles(picking);
              showPicker(null);
            }}
          >
            Done
          </Button>
        }
      />
      <DialogContent sx={{ px: 2.5, pt: 2, pb: 4 }}>
        <PeoplePicker members={members} roles={picking} onChange={setPicking} you={memberId} />
      </DialogContent>
    </>
  );

  return (
    <Dialog
      open={open}
      // Escape on "Who is involved?" goes back to the item.
      onClose={saving ? undefined : picking ? () => showPicker(null) : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
      slotProps={{ paper: { component: "form", onSubmit: handleSubmit, noValidate: true }, transition: { onExited } }}
    >
      {picking ? peopleView : mainView}
    </Dialog>
  );
}
