import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// Vite compiles the actual JSX; rendering runs locally without a browser or network listener.
let vite;
let TaskCard, EventCard, CalendarEventTile, CalendarTaskList, MyDayView, WallDisplaySections;
const theme = createTheme();
const now = new Date("2026-12-03T14:00:00.000Z");
const noop = () => {};
const task = { id: "private", title: "Secret title", kind: "task", dueAt: null, completed: false, isPrivatePlaceholder: true };
const people = { responsible: [{ id: "person", name: "Secret person" }], attending: [] };
const busy = [{ id: "m1", name: "Anna" }, { id: "m2", name: "Mo" }];

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  [TaskCard, EventCard, CalendarEventTile, CalendarTaskList, MyDayView, WallDisplaySections] = await Promise.all([
    "/src/components/items/TaskCard.jsx", "/src/components/items/EventCard.jsx",
    "/src/components/calendar/CalendarEventTile.jsx", "/src/components/calendar/CalendarTaskList.jsx",
    "/src/components/myDay/MyDayView.jsx",
    "/src/components/wallDisplay/WallDisplaySections.jsx",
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

test("calendar tasks have completion checkboxes and edit controls", () => {
  const html = render(CalendarTaskList, {
    tasks: [{ ...task, isPrivatePlaceholder: false }],
    members: [], assignments: [], selectedDate: now, onToggle: noop, onEdit: noop,
  });
  assert.match(html, /aria-label="Edit: Secret title"/);
  assert.match(html, /aria-label="Done: Secret title"/);
  assert.match(html, /type="checkbox"/);
});

test("a calendar task's checkbox shows its saved status and is disabled while saving", () => {
  const html = render(CalendarTaskList, {
    tasks: [{ ...task, isPrivatePlaceholder: false, completed: true }],
    members: [], assignments: [], selectedDate: now,
    savingIds: [task.id], onToggle: noop, onEdit: noop,
  });
  const checkbox = html.match(/<input\b[^>]*type="checkbox"[^>]*>/)?.[0];
  assert.ok(checkbox);
  assert.match(checkbox, /checked/);
  assert.match(checkbox, /disabled/);
});

test("read-only task cards stay noninteractive even when handlers are supplied", () => {
  const html = render(TaskCard, {
    task: { ...task, isPrivatePlaceholder: false, completed: true },
    people: { responsible: [], attending: [] }, now,
    readOnly: true, onToggle: noop, onEdit: noop,
  });
  assert.match(html, /aria-label="Completed: Secret title"/);
  assert.doesNotMatch(html, /type="checkbox"|<button|Edit:/);
});

test("private calendar tasks cannot be completed or edited when the list receives handlers", () => {
  const html = render(CalendarTaskList, {
    tasks: [task], members: [], assignments: [], selectedDate: now, onToggle: noop, onEdit: noop,
  });
  assert.match(html, /Private task/);
  assert.doesNotMatch(html, /Secret|type="checkbox"|<button|Edit:/);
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

test("My Day renders the dedicated private task section with no hidden details", () => {
  const html = render(MyDayView, {
    familyName: "Family", now, urgent: [], mine: [], unassigned: [], privateTasks: [task],
    eventsToday: [], eventsTomorrow: [], members: [], assignments: [], memberId: "member1",
    onToggle: noop, onSaveItem: noop,
  });
  assert.match(html, /Private tasks/);
  assert.doesNotMatch(html, /Secret title|Done: Secret/);
});

test("private task cards show the busy members' avatars, named as busy, without assignment people or roles", () => {
  const html = render(TaskCard, { task, people, busyMembers: busy, now, onToggle: noop, onEdit: noop });
  assert.match(html, /aria-label="Anna, busy"/);
  assert.match(html, /aria-label="Mo, busy"/);
  assert.doesNotMatch(html, /Secret|Responsible|Attending|No one responsible|<button/);
});

test("private event cards show the busy members' avatars, named as busy, without assignment people or roles", () => {
  const html = render(EventCard, { event: { ...task, kind: "event", startsAt: now, endsAt: null }, people, busyMembers: busy, day: now, onEdit: noop });
  assert.match(html, /aria-label="Anna, busy"/);
  assert.match(html, /aria-label="Mo, busy"/);
  assert.doesNotMatch(html, /Secret|Responsible|Attending|No one responsible|<button/);
});

test("My Day and the wall display look up busy members from the placeholder, by name", () => {
  const placeholder = { ...task, id: "busy", kind: "event", title: "Busy", startsAt: now, endsAt: null, memberIds: ["m2", "m1"] };
  // Mo comes first in the family and in the placeholder, so only sorting by name puts Anna first.
  const family = [busy[1], busy[0]];
  const myDay = render(MyDayView, {
    familyName: "Family", now, urgent: [], mine: [], unassigned: [], privateTasks: [],
    eventsToday: [placeholder], eventsTomorrow: [], members: family, assignments: [], memberId: "m1",
    onToggle: noop, onSaveItem: noop,
  });
  assert.ok(myDay.indexOf('aria-label="Anna, busy"') > -1);
  assert.ok(myDay.indexOf('aria-label="Anna, busy"') < myDay.indexOf('aria-label="Mo, busy"'));
  const wall = render(WallDisplaySections, { now, urgent: [], schedule: [placeholder], members: family, assignments: [], readOnly: true });
  assert.ok(wall.indexOf('aria-label="Anna, busy"') > -1);
  assert.ok(wall.indexOf('aria-label="Anna, busy"') < wall.indexOf('aria-label="Mo, busy"'));
});
