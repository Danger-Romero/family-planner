import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import CalendarEventTile from "./CalendarEventTile.jsx";
import CalendarEventsPanel from "./CalendarEventsPanel.jsx";
import { calendarEventEnd, layoutDayEvents } from "../services/calendar.js";
import { clockTime } from "../services/today.js";
import { minTouchTarget } from "../theme/m3.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const PIXELS_PER_MINUTE = 1;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

function eventWhen(event) {
  const start = new Date(event.start);
  const end = calendarEventEnd(event.start, event.end);
  if (event.allDay) {
    // All-day end dates are exclusive; a midnight end belongs to the previous day.
    const lastDay = new Date(Math.max(start.getTime(), end.getTime() - 1));
    const dates =
      start.toDateString() === lastDay.toDateString()
        ? dateFormat.format(start)
        : `${dateFormat.format(start)} – ${dateFormat.format(lastDay)}`;
    return `All day · ${dates}`;
  }
  return `${dateTimeFormat.format(start)} – ${dateTimeFormat.format(end)}`;
}

/** Shared day calendar; height defaults to 500px or fills a sized parent with "100%". */
export default function FamilyDayCalendar({ calendars, selectedDate, height = 500 }) {
  const scroller = useRef(null);
  const timelineStart = useRef(null);
  const [columnWidth, setColumnWidth] = useState(0);
  const [panel, setPanel] = useState({
    open: false,
    memberId: null,
    eventId: null,
  });
  
  const gridColumns = `48px repeat(${Math.max(calendars.length, 1)}, minmax(0, 1fr))`;

  const memberColumns = calendars.map(({ member, events }) => ({
    member,
    eventCount: events.length,
    allDayEvents: events.filter((event) => event.allDay),
    timedEvents: layoutDayEvents(events, selectedDate),
  }));

  const canOpenAllDayDetails = columnWidth - 8 >= minTouchTarget;

  useEffect(() => {
    const node = scroller.current;
    const measure = () =>
      setColumnWidth(
        Math.max(
          0,
          (node.clientWidth - 48) / Math.max(calendars.length, 1) - 1,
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
  const openEvent = (memberId, eventId) => {
    setPanel({ open: true, memberId, eventId });
  };
  const closePanel = () =>
    setPanel((current) => ({ ...current, open: false }));

  const dayStart = new Date(selectedDate);
  dayStart.setHours(0, 0, 0, 0);

  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  // Local days can contain 23 or 25 hours when daylight saving time changes.
  const timelineHeight = ((dayEnd - dayStart) / MINUTE) * PIXELS_PER_MINUTE;
  const hours = [];
  for (let time = dayStart.getTime(); time < dayEnd.getTime(); time += HOUR) {
    hours.push({
      date: new Date(time),
      top: ((time - dayStart.getTime()) / MINUTE) * PIXELS_PER_MINUTE,
    });
  }

  const morning = new Date(dayStart);
  morning.setHours(8, 0, 0, 0);
  const eightAmMinutes = (morning - dayStart) / MINUTE;
  const eventStarts = memberColumns.flatMap(({ timedEvents }) =>
    timedEvents.map(({ topMinutes }) => topMinutes),
  );
  const startMinutes = Math.min(eightAmMinutes, ...eventStarts);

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
          {memberColumns.map(({ member, eventCount }, index) => (
            <Box
              key={`heading-${member.id}`}
              component="h4"
              sx={{
                gridRow: 1,
                gridColumn: index + 2,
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
                onClick={() =>
                  setPanel({ open: true, memberId: member.id, eventId: null })
                }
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
          ))}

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
          {memberColumns.map(({ member, allDayEvents }, index) => (
            <Box
              key={`all-day-${member.id}`}
              component="ul"
              role="list"
              aria-label={`All-day events for ${member.name}`}
              sx={{
                gridRow: 2,
                gridColumn: index + 2,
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
                    timeDescription={eventWhen(event)}
                    interactive={canOpenAllDayDetails}
                    onOpen={() => openEvent(member.id, event.id)}
                  />
                </Box>
              ))}
            </Box>
          ))}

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
            {hours.map(({ date, top }) => (
              <Box
                key={date.getTime()}
                sx={{
                  position: "absolute",
                  top: `${top}px`,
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
            {hours.map(({ date, top }) => (
              <Typography
                key={date.getTime()}
                component="time"
                dateTime={date.toISOString()}
                variant="labelSmall"
                sx={{
                  position: "absolute",
                  top: `${top}px`,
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
          {memberColumns.map(({ member, timedEvents }, index) => (
            <Box
              key={`timeline-${member.id}`}
              component="ul"
              role="list"
              aria-label={`Timed events for ${member.name}`}
              sx={{
                gridRow: 3,
                gridColumn: index + 2,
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
                  const eventHeight = durationMinutes * PIXELS_PER_MINUTE;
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
                        top: `${topMinutes * PIXELS_PER_MINUTE}px`,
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
                        timeDescription={eventWhen(event)}
                        fill
                        interactive={canOpenDetails}
                        onOpen={() => openEvent(member.id, event.id)}
                      />
                    </Box>
                  );
                },
              )}
            </Box>
          ))}
        </Box>
      </Box>
      <CalendarEventsPanel
        open={panel.open}
        calendar={activeCalendar}
        selectedEventId={panel.eventId}
        formatEventTime={eventWhen}
        onSelectEvent={(eventId) => openEvent(panel.memberId, eventId)}
        onClose={closePanel}
      />
    </>
  );
}
