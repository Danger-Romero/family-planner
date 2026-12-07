import CheckBoxOutlined from "@mui/icons-material/CheckBoxOutlined";
import CheckBoxOutlineBlank from "@mui/icons-material/CheckBoxOutlineBlank";
import Flag from "@mui/icons-material/Flag";
import Schedule from "@mui/icons-material/Schedule";
import LockOutlined from "@mui/icons-material/LockOutlined";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { deadlineLabel, dueLabel, urgencyLabel } from "../../services/planning/myDay.js";
import BusyPeople from "../assignments/BusyPeople.jsx";
import People from "../assignments/People.jsx";

/**
 * One task on the My Day page: a checkbox to mark it done, its title, when it's due and its people.
 * An urgent task gets the error outline (`color="error"` on the Card) and says why it's urgent.
 * Ticking calls `onToggle(task, done)`; the page saves it. While `saving`, the checkbox waits.
 *
 * The whole card is a button that calls `onEdit(task)`. A button can't hold the checkbox, so the
 * CardActionArea lies under the content and fills the card, and the content lets clicks through
 * to it, except on the checkbox. The action area is a child of the Card, so the card gets the
 * theme's tappable-card states (src/theme/components/card.js). In readOnly mode, a static icon
 * shows completion and the card has no controls. Without `onToggle`, completion stays a static
 * icon while `onEdit` can still make the card editable.
 *
 * A private task (`task.isPrivatePlaceholder`) shows `busyMembers` as plain avatars instead of its people.
 */
export default function TaskCard({ task, people, busyMembers = [], now, urgent = false, saving = false, readOnly = false, onToggle, onEdit }) {
  const blocked = task.isPrivatePlaceholder === true;
  const title = blocked ? "Private task" : task.title;
  const editable = !readOnly && !blocked && Boolean(onEdit);
  const StatusIcon = blocked ? LockOutlined : task.completed ? CheckBoxOutlined : CheckBoxOutlineBlank;
  const reason = urgent && !blocked ? urgencyLabel(task, now) : null;
  const ReasonIcon = reason === "Flagged" ? Flag : Schedule;
  // Urgent: the day or time it's due. Otherwise "by 15:00" today, the day ("Wed 21 Oct") on another
  // day, or nothing for a task without a date.
  const when = urgent ? dueLabel(task, now) : deadlineLabel(task, now);

  return (
    <Card component="li" variant="outlined" color={urgent ? "error" : undefined} sx={{ position: "relative" }}>
      <Stack
        direction="row"
        sx={{
          gap: 0.5, alignItems: "flex-start", p: 1.5, pl: 0.5,
          // Above the action area, but clicks go through to it.
          position: "relative", zIndex: 1, pointerEvents: editable ? "none" : undefined,
        }}
      >
        {readOnly || blocked || !onToggle ? (
          <Box
            role="img"
            aria-label={blocked ? "Private task" : `${task.completed ? "Completed" : "Incomplete"}: ${title}`}
            sx={{ width: 48, height: 48, flexShrink: 0, display: "grid", placeItems: "center", color: "text.secondary" }}
          >
            <StatusIcon sx={{ fontSize: 18 }} />
          </Box>
        ) : (
          <Checkbox
            checked={task.completed}
            disabled={saving}
            onChange={(event) => onToggle(task, event.target.checked)}
            slotProps={{ input: { "aria-label": `Done: ${task.title}` } }}
            sx={{ pointerEvents: "auto" }}
          />
        )}
        <Stack sx={{ flex: 1, minWidth: 0, pt: 1.5, gap: 1 }}>
          <Typography
            variant="titleMedium"
            component="h3"
            sx={!blocked && task.completed ? { textDecorationLine: "line-through", color: "text.secondary" } : undefined}
          >
            {title}
          </Typography>
          <Stack direction="row" sx={{ alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
            {reason && (
              <Typography
                variant="labelLarge"
                sx={{ color: "error.main", display: "inline-flex", alignItems: "center", gap: 0.5 }}
              >
                <ReasonIcon sx={{ fontSize: 16 }} />
                {reason}
              </Typography>
            )}
            {when && (
              <Typography variant="bodySmall" sx={{ color: "text.secondary" }}>
                {when}
              </Typography>
            )}
            <Box sx={{ flex: 1 }} />
            {blocked ? <BusyPeople members={busyMembers} /> : <People {...people} />}
          </Stack>
        </Stack>
      </Stack>
      {editable && (
        // After the content, so the checkbox comes first when tabbing, as it does when reading.
        <CardActionArea
          aria-label={`Edit: ${task.title}`}
          onClick={() => onEdit(task)}
          sx={{ position: "absolute", inset: 0 }}
        />
      )}
    </Card>
  );
}
