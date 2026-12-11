import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import { barHeight } from "../layout/NavigationBar.jsx";

/**
 * Tells the user when a page has stopped checking for other members' changes (`paused`, with an
 * Update button that calls `onUpdate`), or when a check failed (`error`). It sits where the undo
 * snackbar does, `bottom` px above the navigation bar, and stays away while that one is shown
 * (`hidden`). It has no auto-hide: it goes when the page resumes or a check succeeds.
 */
export default function UpdatesBar({ paused, error = "", hidden = false, onUpdate, bottom = 16 }) {
  const snackbarBottom = `calc(${barHeight}px + env(safe-area-inset-bottom) + ${bottom}px)`;
  return (
    <Snackbar
      open={!hidden && (paused || Boolean(error))}
      message={paused ? "Updates paused" : error}
      action={paused ? <Button color="inherit" onClick={onUpdate}>Update</Button> : undefined}
      sx={{ bottom: { xs: snackbarBottom, sm: snackbarBottom } }}
    />
  );
}
