import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import CalendarEventTile from "./CalendarEventTile.jsx";
import { minTouchTarget } from "../../theme/m3.js";

/** One member's three cells share the parent calendar's grid without a wrapper. */
export default function CalendarMemberColumn({
  memberColumn,
  gridColumn,
  columnWidth,
  timelineHeight,
  pixelsPerMinute,
  onOpenMemberEvents,
  onOpenEventDetails,
}) {
  const { member, eventCount, allDayEvents, timedEvents } = memberColumn;
  const canOpenAllDayDetails = columnWidth - 8 >= minTouchTarget;

  return (
    <>
      <Box
        component="h4"
        sx={{
          gridRow: 1,
          gridColumn,
          minWidth: 0,
          m: 0,
          overflowWrap: "anywhere",
          borderBottom: 1,
          borderColor: "divider",
          position: "sticky",
          top: 0,
          zIndex: 2,
          bgcolor: "background.paper",
        }}
      >
        <ButtonBase
          type="button"
          aria-label={`View events for ${member.name} (${eventCount})`}
          aria-haspopup="dialog"
          onClick={() => onOpenMemberEvents(member.id)}
          sx={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            minWidth: 0,
            minHeight: minTouchTarget,
            height: "100%",
            p: 0.5,
            textAlign: "center",
            "&.Mui-focusVisible": {
              outline: "3px solid",
              outlineColor: "primary.main",
              outlineOffset: -3,
            },
          }}
        >
          <Typography
            component="span"
            variant="titleSmall"
            sx={{
              maxWidth: "100%",
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
            }}
          >
            {member.name}
          </Typography>
          <Typography
            component="span"
            variant="labelSmall"
            sx={{ color: "text.secondary" }}
          >
            {eventCount} {eventCount === 1 ? "event" : "events"}
          </Typography>
        </ButtonBase>
      </Box>

      <Box
        component="ul"
        role="list"
        aria-label={`All-day events for ${member.name}`}
        sx={{
          gridRow: 2,
          gridColumn,
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
          minWidth: 0,
          m: 0,
          p: 0.5,
          listStyle: "none",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {allDayEvents.map((event) => (
          <Box
            key={event.id}
            component="li"
            aria-hidden={!canOpenAllDayDetails || undefined}
          >
            <CalendarEventTile
              event={event}
              member={member}
              interactive={canOpenAllDayDetails}
              onOpen={() => onOpenEventDetails(member.id, event.id)}
            />
          </Box>
        ))}
      </Box>

      <Box
        component="ul"
        role="list"
        aria-label={`Timed events for ${member.name}`}
        sx={{
          gridRow: 3,
          gridColumn,
          position: "relative",
          height: `${timelineHeight}px`,
          minWidth: 0,
          m: 0,
          p: 0,
          listStyle: "none",
          borderInlineStart: "1px solid",
          borderColor: "divider",
        }}
      >
        {timedEvents.map(
          ({ event, topMinutes, durationMinutes, lane, laneCount }) => {
            const eventHeight = durationMinutes * pixelsPerMinute;
            const canOpenDetails =
              eventHeight - 2 >= minTouchTarget &&
              columnWidth / laneCount - 2 >= minTouchTarget;

            return (
              <Box
                key={event.id}
                component="li"
                aria-hidden={!canOpenDetails || undefined}
                sx={{
                  position: "absolute",
                  top: `${topMinutes * pixelsPerMinute}px`,
                  height: `${eventHeight}px`,
                  insetInlineStart: `${(lane / laneCount) * 100}%`,
                  width: `${100 / laneCount}%`,
                  boxSizing: "border-box",
                  minWidth: 0,
                  p: "1px",
                }}
              >
                <CalendarEventTile
                  event={event}
                  member={member}
                  fill
                  interactive={canOpenDetails}
                  onOpen={() => onOpenEventDetails(member.id, event.id)}
                />
              </Box>
            );
          },
        )}
      </Box>
    </>
  );
}
