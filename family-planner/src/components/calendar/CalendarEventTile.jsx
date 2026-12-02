import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import LockOutlined from "@mui/icons-material/LockOutlined";
import { calendarEventEnd, formatCalendarEventTime } from "../../services/planning/calendar.js";
import { clockTime } from "../../services/planning/today.js";
import { minTouchTarget } from "../../theme/m3.js";

/** Small tiles stay visual; interactive tiles include a full date/time label. */
export default function CalendarEventTile({ event, member, interactive, fill = false, onOpen }) {
  const blocked = event.isPrivatePlaceholder === true;
  const title = blocked ? "Busy" : event.title;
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
        {blocked && <LockOutlined aria-hidden="true" sx={{ fontSize: 12, mr: 0.5 }} />}
        {title}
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
  return interactive && !blocked ? (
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
    <Box
      aria-hidden={blocked ? undefined : true}
      role={blocked ? "img" : undefined}
      aria-label={blocked ? `${member.name}: Busy, ${formatCalendarEventTime(event)}` : undefined}
      sx={sx}
    >
      {content}
    </Box>
  );
}
