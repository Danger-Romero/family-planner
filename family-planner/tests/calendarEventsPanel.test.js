import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

let vite;
let CalendarEventsPanel;
const theme = createTheme({
  components: { MuiDialog: { defaultProps: { disablePortal: true } } },
});
const noop = () => {};
const event = {
  id: "event1", title: "Dentist", allDay: false,
  start: "2026-12-07T09:00:00.000Z", end: "2026-12-07T10:00:00.000Z",
};
const privateEvent = { ...event, id: "private1", title: "Secret title", isPrivatePlaceholder: true };
const calendar = { member: { id: "m1", name: "Anna" }, events: [event, privateEvent] };

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  CalendarEventsPanel = (await vite.ssrLoadModule("/src/components/calendar/CalendarEventsPanel.jsx")).default;
});
after(async () => { await vite?.close(); });

function render(props) {
  return renderToStaticMarkup(React.createElement(ThemeProvider, { theme },
    React.createElement(CalendarEventsPanel, {
      open: true, calendar, selectedEventId: event.id, onSelectEvent: noop, onClose: noop, ...props,
    }),
  ));
}

test("editable event details offer Go to event instead of Back to events", () => {
  const html = render({ onEditEvent: noop });
  assert.match(html, /Dentist/);
  assert.match(html, /For Anna/);
  assert.match(html, /Go to event/);
  assert.doesNotMatch(html, /Back to events/);
});

test("event details without an editor retain the list navigation", () => {
  const html = render({});
  assert.match(html, /Back to events/);
  assert.doesNotMatch(html, /Go to event/);
});

test("the member's event list only offers editing after an event is selected", () => {
  const html = render({ selectedEventId: null, onEditEvent: noop });
  assert.match(html, /Events for Anna/);
  assert.match(html, /View event: Dentist/);
  assert.match(html, /Busy/);
  assert.doesNotMatch(html, /Go to event|Back to events|Secret title/);
});

test("private placeholders cannot show event details or an edit action", () => {
  const html = render({ selectedEventId: privateEvent.id, onEditEvent: noop });
  assert.match(html, /Busy/);
  assert.doesNotMatch(html, /Secret title|Go to event|For Anna/);
});
