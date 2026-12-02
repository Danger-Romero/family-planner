import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { calendarEventEnd, formatCalendarEventTime } from "../../services/planning/calendar.js";
import { clockTime } from "../../services/planning/today.js";
import { minTouchTarget } from "../../theme/m3.js";

/** Small tiles stay visual; interactive tiles include a full date/time label. */
export default function CalendarEventTile({ event, member, interactive, fill = false, onOpen }) {
  const content = (
    <>
      <Typography
        component="span"
        variant="bodySmall"
        sx={{
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: fill ? 3 : 2,
          overflow: "hidden",
          overflowWrap: "anywhere",
        }}
      >
        {event.title}
      </Typography>
      {!event.allDay && (!fill || interactive) && (
        <Typography
          component="span"
          variant="labelSmall"
          sx={{
            flexShrink: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {clockTime(new Date(event.start))}–
          {clockTime(calendarEventEnd(event.start, event.end))}
        </Typography>
      )}
    </>
  );
  const sx = {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "flex-start",
    width: "100%",
    height: fill ? "100%" : undefined,
    minHeight: fill ? 0 : minTouchTarget,
    minWidth: 0,
    boxSizing: "border-box",
    p: 0.5,
    borderRadius: 1,
    overflow: "hidden",
    textAlign: "start",
    bgcolor: "secondary.main",
    color: "secondary.contrastText",
  };
  return interactive ? (
    <ButtonBase
      type="button"
      aria-label={`${member.name}: ${event.title}, ${formatCalendarEventTime(event)}`}
      aria-haspopup="dialog"
      onClick={onOpen}
      sx={{
        ...sx,
        "&.Mui-focusVisible": {
          outline: "3px solid",
          outlineColor: "primary.main",
          outlineOffset: -3,
        },
        "&:hover": { boxShadow: "inset 0 0 0 1px currentColor" },
      }}
    >
      {content}
    </ButtonBase>
  ) : (
    <Box aria-hidden="true" sx={sx}>
      {content}
    </Box>
  );
}
