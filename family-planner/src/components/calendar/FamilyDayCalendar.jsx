import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CalendarMemberColumn from "./CalendarMemberColumn.jsx";
import CalendarEventsPanel from "./CalendarEventsPanel.jsx";
import { buildDayTimeline, layoutDayEvents } from "../../services/planning/calendar.js";
import { clockTime } from "../../services/planning/myDay.js";

const PIXELS_PER_MINUTE = 1;
const TIME_COLUMN_WIDTH = 48;

/** Shared day calendar; height defaults to 500px or fills a sized parent with "100%". */
export default function FamilyDayCalendar({
  calendars,
  selectedDate,
  height = 500,
  onEditEvent,
}) {
  const scroller = useRef(null);
  const timelineStart = useRef(null);
  const [columnWidth, setColumnWidth] = useState(0);
  const [panel, setPanel] = useState({
    open: false,
    memberId: null,
    eventId: null,
    editEventId: null,
  });

  const gridColumns = `${TIME_COLUMN_WIDTH}px repeat(${Math.max(calendars.length, 1)}, minmax(0, 1fr))`;

  const memberColumns = calendars.map(({ member, events }) => ({
    member,
    eventCount: events.length,
    allDayEvents: events.filter((event) => event.allDay),
    timedEvents: layoutDayEvents(events, selectedDate),
  }));

  useEffect(() => {
    const node = scroller.current;
    const measure = () =>
      setColumnWidth(
        Math.max(
          0,
          (node.clientWidth - TIME_COLUMN_WIDTH) / Math.max(calendars.length, 1) - 1,
        ),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [calendars.length]);

  const activeCalendar = calendars.find(
    ({ member }) => member.id === panel.memberId,
  );
  function openMemberEvents(memberId) {
    setPanel({ open: true, memberId, eventId: null, editEventId: null });
  }

  function openEventDetails(memberId, eventId) {
    setPanel({ open: true, memberId, eventId, editEventId: null });
  }

  const closePanel = () => setPanel((current) => ({ ...current, open: false }));

  function handleEditEvent(eventId) {
    setPanel((current) => ({ ...current, open: false, editEventId: eventId }));
  }

  function handlePanelExited() {
    // Finish closing and restore focus before opening the editor.
    if (panel.editEventId) onEditEvent(panel.editEventId);
  }

  const { hours, dayDurationMinutes, morningMinutes } = buildDayTimeline(selectedDate);
  const timelineHeight = dayDurationMinutes * PIXELS_PER_MINUTE;
  const eventStarts = memberColumns.flatMap(({ timedEvents }) =>
    timedEvents.map(({ topMinutes }) => topMinutes),
  );
  const startMinutes = Math.min(morningMinutes, ...eventStarts);

  useLayoutEffect(() => {
    const container = scroller.current;
    const timeline = timelineStart.current;
    if (!container || !timeline) return;

    const headerHeight =
      container.querySelector("h4")?.getBoundingClientRect().height ?? 0;

    container.scrollTop +=
      timeline.getBoundingClientRect().top -
      container.getBoundingClientRect().top -
      container.clientTop -
      headerHeight +
      startMinutes * PIXELS_PER_MINUTE;
  }, [selectedDate, startMinutes]);

  return (
    <>
      <Box
        ref={scroller}
        component="section"
        tabIndex={0}
        aria-label={`Family calendar for ${selectedDate.toLocaleDateString(
          undefined,
          {
            dateStyle: "full",
          },
        )}`}
        sx={{
          height,
          minHeight: 0,
          overflowY: "auto",
          minWidth: 0,
          boxSizing: "border-box",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.default",
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: -2,
          },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: gridColumns,
            minWidth: 0,
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              gridRow: 1,
              gridColumn: 1,
              borderBottom: 1,
              borderColor: "divider",
              position: "sticky",
              top: 0,
              zIndex: 2,
              bgcolor: "background.paper",
            }}
          />
          <Typography
            component="span"
            variant="labelSmall"
            sx={{
              gridRow: 2,
              gridColumn: 1,
              p: 0.5,
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            All day
          </Typography>
          {/* Hour lines span every column and use the same offsets as the labels. */}
          <Box
            aria-hidden="true"
            sx={{
              gridRow: 3,
              gridColumn: "1 / -1",
              position: "relative",
              height: `${timelineHeight}px`,
              pointerEvents: "none",
            }}
          >
            {hours.map(({ date, topMinutes }) => (
              <Box
                key={date.getTime()}
                sx={{
                  position: "absolute",
                  top: `${topMinutes * PIXELS_PER_MINUTE}px`,
                  insetInline: 0,
                  borderTop: 1,
                  borderColor: "divider",
                }}
              />
            ))}
          </Box>
          <Box
            ref={timelineStart}
            aria-hidden="true"
            sx={{
              gridRow: 3,
              gridColumn: 1,
              position: "relative",
              height: `${timelineHeight}px`,
            }}
          >
            {hours.map(({ date, topMinutes }) => (
              <Typography
                key={date.getTime()}
                component="time"
                dateTime={date.toISOString()}
                variant="labelSmall"
                sx={{
                  position: "absolute",
                  top: `${topMinutes * PIXELS_PER_MINUTE}px`,
                  insetInline: 0,
                  pt: 0.5,
                  textAlign: "center",
                  color: "text.secondary",
                }}
              >
                {clockTime(date)}
              </Typography>
            ))}
          </Box>
          {memberColumns.map((memberColumn, index) => (
            <CalendarMemberColumn
              key={memberColumn.member.id}
              memberColumn={memberColumn}
              gridColumn={index + 2}
              columnWidth={columnWidth}
              timelineHeight={timelineHeight}
              pixelsPerMinute={PIXELS_PER_MINUTE}
              onOpenMemberEvents={openMemberEvents}
              onOpenEventDetails={openEventDetails}
            />
          ))}
        </Box>
      </Box>
      <CalendarEventsPanel
        open={panel.open}
        calendar={activeCalendar}
        selectedEventId={panel.eventId}
        onSelectEvent={(eventId) => openEventDetails(panel.memberId, eventId)}
        onEditEvent={onEditEvent ? handleEditEvent : undefined}
        onClose={closePanel}
        onExited={handlePanelExited}
      />
    </>
  );
}
