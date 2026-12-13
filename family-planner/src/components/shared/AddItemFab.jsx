import AddIcon from "@mui/icons-material/Add";
import Fab from "@mui/material/Fab";
import { barHeight } from "../layout/NavigationBar.jsx";

/**
 * How far above the navigation bar the "+" reaches, in px: a 16px gap, the 56px button and another
 * 16px gap. Pages keep this much free under their content and pass it as the Updates bar's `bottom`.
 */
export const fabClearance = 88;

/**
 * The "+" that adds a task or an event: the theme's M3 FAB, fixed above the navigation bar in the
 * bottom right corner. `onClick` opens the page's item dialog.
 */
export default function AddItemFab({ onClick }) {
  return (
    <Fab
      aria-label="New task or event"
      onClick={onClick}
      sx={{ position: "fixed", right: 16, bottom: `calc(${barHeight}px + env(safe-area-inset-bottom) + 16px)` }}
    >
      <AddIcon />
    </Fab>
  );
}
