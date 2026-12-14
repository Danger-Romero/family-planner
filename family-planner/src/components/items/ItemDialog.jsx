import ChevronLeft from "@mui/icons-material/ChevronLeft";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useId, useRef, useState } from "react";
import useItemForm from "../../hooks/useItemForm.js";
import PeoplePicker from "../assignments/PeoplePicker.jsx";
import DialogTopBar from "../shared/DialogTopBar.jsx";
import ItemForm from "./ItemForm.jsx";

/**
 * The dialog for adding or changing a task or an event, and choosing who is involved. It reads `item`
 * and `assignments` only when it mounts, so give it a new `key` each time it opens. Closing it after
 * a save or a delete is up to the parent.
 * `newItemValues` ({ kind, date }) starts a new item as that kind on that day; it's ignored when
 * editing, and read only on mount too.
 */
export default function ItemDialog({
  open, item = null, members = [], assignments = [], memberId, onSave, onClose, onDelete, onExited,
  newItemValues,
}) {
  const titleId = useId();
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down("sm"), { noSsr: true });

  const form = useItemForm({ item, assignments, memberId, onSave, newItemValues });
  const { heading, roles, setRoles, saving, handleSubmit } = form;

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
  function showPicker(next) {
    moved.current = true;
    setPicking(next);
  }
  // Escape on "Who is involved?" goes back to the item.
  const closeOrGoBack = picking ? () => showPicker(null) : onClose;

  const cancelButton = <Button variant="text" onClick={onClose} disabled={saving}>Cancel</Button>;
  // Save and Done have their own keys: otherwise React reuses Done as this submit button, and Done saves too.
  // Save stays enabled without a title: Tab still reaches it, and Save or Enter says what's missing.
  const saveButton = <Button key="save" type="submit" variant="contained" disabled={saving}>Save</Button>;
  const backButton = (
    <Button variant="text" startIcon={<ChevronLeft />} onClick={() => showPicker(null)}>
      Back
    </Button>
  );
  const doneButton = (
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
  );

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : closeOrGoBack}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
      slotProps={{ paper: { component: "form", onSubmit: handleSubmit, noValidate: true }, transition: { onExited } }}
    >
      <DialogTopBar
        titleId={titleId}
        titleRef={picking ? peopleTitleRef : undefined}
        title={picking ? "Who is involved?" : heading}
        start={picking ? backButton : cancelButton}
        end={picking ? doneButton : saveButton}
      />
      <DialogContent sx={{ px: 2.5, pt: 2, pb: 4 }}>
        {picking ? (
          <PeoplePicker members={members} roles={picking} onChange={setPicking} you={memberId} />
        ) : (
          <ItemForm
            form={form}
            item={item}
            members={members}
            onDelete={onDelete}
            onOpenPeople={() => showPicker({ ...roles })}
            peopleRowRef={peopleRowRef}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
