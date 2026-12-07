import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import { useState } from "react";
import { barHeight } from "../layout/NavigationBar.jsx";

/** The deleted item's Undo message, with focus returned to the page when its button disappears. */
export default function ItemDeleteSnackbar({
  pendingDelete, onUndo, onDeleteNow, headingRef, dialogOpen, bottom = 16,
}) {
  // Keep the title while the snackbar shrinks away.
  const [lastDeleted, setLastDeleted] = useState(pendingDelete);
  if (pendingDelete && pendingDelete !== lastDeleted) setLastDeleted(pendingDelete);

  function handleUndo() {
    onUndo();
    if (!dialogOpen) headingRef.current?.focus({ preventScroll: true });
  }

  function handleExit(snackbar) {
    if (snackbar.contains(document.activeElement)) headingRef.current?.focus({ preventScroll: true });
  }

  const snackbarBottom = `calc(${barHeight}px + env(safe-area-inset-bottom) + ${bottom}px)`;
  return (
    <Snackbar
      open={Boolean(pendingDelete)}
      message={lastDeleted && `Deleted "${lastDeleted.title}"`}
      action={<Button color="inherit" onClick={handleUndo}>Undo</Button>}
      // Clicking elsewhere leaves Undo available; Escape finishes the delete immediately.
      onClose={(_, reason) => {
        if (reason === "escapeKeyDown") onDeleteNow();
      }}
      slotProps={{ transition: { onExit: handleExit } }}
      sx={{ bottom: { xs: snackbarBottom, sm: snackbarBottom } }}
    />
  );
}
