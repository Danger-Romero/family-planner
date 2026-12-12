import { useId, useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import { formatCalendarEventTime } from "../../services/planning/calendar.js";
import { minTouchTarget } from "../../theme/m3.js";

/** Shows a member's event list, or the details of the selected event. */
export default function CalendarEventsPanel({
  open, calendar, selectedEventId, onSelectEvent, onEditEvent, onClose, onExited,
}) {
  const closeButton = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const activeEvent = calendar?.events.find((event) => event.id === selectedEventId && !event.isPrivatePlaceholder);
  const events = [...(calendar?.events ?? [])].sort(
    (first, second) =>
      Number(second.allDay) - Number(first.allDay) ||
      new Date(first.start) - new Date(second.start),
  );

  function selectEvent(eventId) {
    // Close stays mounted when the list is replaced by event details.
    onSelectEvent(eventId);
    closeButton.current?.focus();
  }

  return (
    <Dialog
      open={open && Boolean(calendar)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
      aria-describedby={activeEvent ? descriptionId : undefined}
      slotProps={{ transition: { onExited } }}
    >
      <DialogTitle
        id={titleId}
        component="h2"
        variant="titleLarge"
        sx={{ overflowWrap: "anywhere" }}
      >
        {activeEvent?.title ?? (calendar ? `Events for ${calendar.member.name}` : "Events")}
      </DialogTitle>
      <DialogContent sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
        {activeEvent ? (
          <>
            <Typography id={descriptionId} variant="bodyMedium">
              {formatCalendarEventTime(activeEvent)}
            </Typography>
            <Typography variant="bodyMedium" sx={{ mt: 1 }}>
              For {calendar.member.name}
            </Typography>
          </>
        ) : events.length === 0 ? (
          <Typography variant="bodyMedium">
            No events for this date.
          </Typography>
        ) : (
          <Box
            component="ul"
            role="list"
            sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}
          >
            {events.map((event) => (
              <Box key={event.id} component="li" sx={{ minWidth: 0 }}>
                <Box
                  component={event.isPrivatePlaceholder ? "div" : ButtonBase}
                  type={event.isPrivatePlaceholder ? undefined : "button"}
                  aria-label={`${event.isPrivatePlaceholder ? "Busy" : `View event: ${event.title}`}, ${formatCalendarEventTime(event)}`}
                  onClick={event.isPrivatePlaceholder ? undefined : () => selectEvent(event.id)}
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "stretch",
                    width: "100%",
                    minHeight: minTouchTarget,
                    minWidth: 0,
                    p: 1,
                    textAlign: "start",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    "&.Mui-focusVisible": {
                      outline: "3px solid",
                      outlineColor: "primary.main",
                      outlineOffset: -3,
                    },
                  }}
                >
                  <Typography component="span" variant="bodyMedium">
                    {event.isPrivatePlaceholder ? "🔒 Busy" : event.title}
                  </Typography>
                  <Typography component="span" variant="bodySmall" sx={{ color: "text.secondary" }}>
                    {formatCalendarEventTime(event)}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {activeEvent && (onEditEvent ? (
          <Button key="edit" onClick={() => onEditEvent(activeEvent.id)}>
            Go to event
          </Button>
        ) : (
          <Button key="back" onClick={() => selectEvent(null)}>
            Back to events
          </Button>
        ))}
        <Button key="close" ref={closeButton} autoFocus onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
