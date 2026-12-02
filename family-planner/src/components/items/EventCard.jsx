import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { eventTimes } from "../../services/planning/today.js";
import People from "../assignments/People.jsx";

/**
 * One event on the Today page: its times in a 48px column (as wide as a task's checkbox), its title and its people.
 * `day` is any time on the day the card is listed under; the times are as seen on that day.
 *
 * With `onEdit`, the whole card is a button that calls `onEdit(event)`: the CardActionArea lies
 * under the content and fills the card, and the content lets clicks through to it (as in TaskCard).
 */
export default function EventCard({ event, people, day, onEdit }) {
  const { start, end } = eventTimes(event, day);
  return (
    <Card component="li" variant="outlined" sx={{ position: "relative" }}>
      <Stack
        direction="row"
        sx={{
          gap: 0.5, alignItems: "flex-start", p: 1.5, pl: 0.5,
          // Above the action area, but clicks go through to it.
          position: "relative", zIndex: 1, pointerEvents: onEdit ? "none" : undefined,
        }}
      >
        <Stack sx={{ width: 48, flex: "none", alignItems: "center", textAlign: "center" }}>
          {/* A span: title styles are headings by default, and a time isn't one. */}
          <Typography variant="titleSmall" component="span">
            {start}
          </Typography>
          {end && (
            <Typography variant="bodySmall" sx={{ color: "text.secondary" }}>
              {end}
            </Typography>
          )}
        </Stack>
        <Stack sx={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Typography variant="titleMedium" component="h3">
            {event.title}
          </Typography>
          <People {...people} />
        </Stack>
      </Stack>
      {onEdit && (
        <CardActionArea
          aria-label={`Edit: ${event.title}`}
          onClick={() => onEdit(event)}
          sx={{ position: "absolute", inset: 0 }}
        />
      )}
    </Card>
  );
}
