import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// Vite compiles the actual JSX; rendering runs locally without a browser or network listener.
let vite;
let TaskCard, EventCard, CalendarEventTile, TodayView;
const theme = createTheme();
const now = new Date("2026-12-03T14:00:00.000Z");
const noop = () => {};
const task = { id: "private", title: "Secret title", kind: "task", dueAt: null, completed: false, isPrivatePlaceholder: true };
const people = { responsible: [{ id: "person", name: "Secret person" }], attending: [] };

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  [TaskCard, EventCard, CalendarEventTile, TodayView] = await Promise.all([
    "/src/components/items/TaskCard.jsx", "/src/components/items/EventCard.jsx",
    "/src/components/calendar/CalendarEventTile.jsx", "/src/components/today/TodayView.jsx",
  ].map(async (path) => (await vite.ssrLoadModule(path)).default));
});
after(async () => { await vite?.close(); });

function render(Component, props) {
  return renderToStaticMarkup(React.createElement(ThemeProvider, { theme }, React.createElement(Component, props)));
}

test("private task cards show a lock without secret text, people, checkboxes or edit controls", () => {
  const html = render(TaskCard, { task, people, now, onToggle: noop, onEdit: noop });
  assert.match(html, /Private task/);
  assert.doesNotMatch(html, /Secret|type="checkbox"|<button/);
});

test("ordinary task cards retain their title and completion/edit controls", () => {
  const html = render(TaskCard, { task: { ...task, isPrivatePlaceholder: false }, people: { responsible: [], attending: [] }, now, onToggle: noop, onEdit: noop });
  assert.match(html, /Secret title/);
  assert.match(html, /type="checkbox"/);
  assert.match(html, /Edit:/);
});

test("private event cards show Busy without secret text, people or edit controls", () => {
  const html = render(EventCard, { event: { ...task, kind: "event", startsAt: now, endsAt: null }, people, day: now, onEdit: noop });
  assert.match(html, /Busy/);
  assert.doesNotMatch(html, /Secret|<button/);
});

test("private calendar tiles remain accessible and cannot open event details", () => {
  const html = render(CalendarEventTile, {
    event: { id: "private", title: "Secret title", start: now.toISOString(), isPrivatePlaceholder: true },
    member: { name: "Member" }, interactive: true, onOpen: noop,
  });
  assert.match(html, /Member: Busy/);
  assert.match(html, /role="img"/);
  assert.doesNotMatch(html, /Secret|<button|aria-haspopup/);
});

test("Today renders the dedicated private task section with no hidden details", () => {
  const html = render(TodayView, {
    familyName: "Family", now, urgent: [], mine: [], unassigned: [], privateTasks: [task],
    eventsToday: [], eventsTomorrow: [], members: [], assignments: [], memberId: "member1",
    onToggle: noop, onSaveItem: noop,
  });
  assert.match(html, /Private tasks/);
  assert.doesNotMatch(html, /Secret title|Done: Secret/);
});
