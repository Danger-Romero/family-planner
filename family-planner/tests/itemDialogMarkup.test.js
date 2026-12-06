import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// The item dialog's markup in its starting states, compared with tests/golden/item-dialog/.
// A refactoring must leave it unchanged. It covers the main view on a wide screen only: the
// "Who is involved?" view, the phone layout, focus, refs and handlers need the click-through.
// UPDATE_GOLDEN=1 writes the files instead: only on unchanged code, in a commit of its own.
const goldenDir = new URL("./golden/item-dialog/", import.meta.url);
const update = process.env.UPDATE_GOLDEN === "1";

let vite;
let ItemDialog;
let theme;

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  ItemDialog = (await vite.ssrLoadModule("/src/components/items/ItemDialog.jsx")).default;
  const app = (await vite.ssrLoadModule("/src/theme/index.js")).theme;
  // Without a portal, the open dialog renders in place, so the server can draw it.
  theme = createTheme(app, { components: { MuiDialog: { defaultProps: { disablePortal: true } } } });
});
after(async () => { await vite?.close(); });

function noop() {}
const members = [
  { id: "m1", name: "Anna", memberType: "adult" },
  { id: "m2", name: "Theo", memberType: "child" },
];

function item(values) {
  return {
    completed: false, dueAt: null, startsAt: null, endsAt: null, allDay: false,
    manuallyUrgent: false, visibility: "everyone", ...values,
  };
}

const states = {
  "new": { item: null, assignments: [] },
  "task-dated": {
    item: item({
      id: "t1", kind: "task", title: "Pay the rent", createdBy: "m1",
      dueAt: new Date(2026, 11, 7, 15, 0), manuallyUrgent: true, visibility: "onlyMe",
    }),
    assignments: [
      { item: "t1", member: "m1", role: "responsible" },
      { item: "t1", member: "m2", role: "attending" },
    ],
    onDelete: noop,
  },
  "task-undated-other": {
    item: item({ id: "t2", kind: "task", title: "Water the plants", createdBy: "m2" }),
    assignments: [],
    onDelete: noop,
  },
  "event-timed": {
    item: item({
      id: "e1", kind: "event", title: "Dentist", createdBy: "m1",
      startsAt: new Date(2026, 11, 7, 9, 0), endsAt: new Date(2026, 11, 7, 10, 30),
    }),
    assignments: [{ item: "e1", member: "m1", role: "responsible" }],
    onDelete: noop,
  },
  "event-no-end": {
    item: item({ id: "e1", kind: "event", title: "Dentist", createdBy: "m1", startsAt: new Date(2026, 11, 7, 9, 0) }),
    assignments: [{ item: "e1", member: "m1", role: "responsible" }],
    onDelete: noop,
  },
  "event-all-day": {
    item: item({ id: "e2", kind: "event", title: "Holiday", createdBy: "m1", startsAt: new Date(2026, 11, 7), allDay: true }),
    assignments: [],
    onDelete: noop,
  },
  "event-multi-day": {
    item: item({
      id: "e3", kind: "event", title: "Trip", createdBy: "m1",
      startsAt: new Date(2026, 11, 7, 22, 0), endsAt: new Date(2026, 11, 9, 10, 0),
    }),
    assignments: [],
    onDelete: noop,
  },
};

/** Drops the generated styles and numbers React's ids in order, so only real changes show. */
function normalize(html) {
  const ids = new Map();
  return html
    .replace(/<style[^>]*>.*?<\/style>/g, "")
    .replace(/_R_[A-Za-z0-9]+_/g, (id) => {
      if (!ids.has(id)) ids.set(id, `_id${ids.size + 1}_`);
      return ids.get(id);
    })
    .replaceAll("><", ">\n<");
}

for (const [name, props] of Object.entries(states)) {
  test(`the item dialog's markup is unchanged: ${name}`, async (t) => {
    const html = normalize(renderToStaticMarkup(
      React.createElement(ThemeProvider, { theme },
        React.createElement(ItemDialog, {
          open: true, members, memberId: "m1", onSave: noop, onClose: noop, ...props,
        })),
    ));
    const file = new URL(`${name}.html`, goldenDir);
    if (update) {
      await mkdir(goldenDir, { recursive: true });
      await writeFile(file, `${html}\n`);
      t.skip("wrote the golden file");
      return;
    }
    // Windows checkouts may turn the golden's line endings into \r\n.
    assert.equal(html, (await readFile(file, "utf8")).replaceAll("\r\n", "\n").trimEnd());
  });
}
