import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// Vite compiles the actual JSX; rendering runs locally without a browser or network listener.
let vite;
let AddMemberForm;
const theme = createTheme();

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  AddMemberForm = (await vite.ssrLoadModule("/src/components/family/AddMemberForm.jsx")).default;
});
after(async () => { await vite?.close(); });

function render(Component, props) {
  return renderToStaticMarkup(React.createElement(ThemeProvider, { theme }, React.createElement(Component, props)));
}

test("the add-member form separates the name from the login account", () => {
  const html = render(AddMemberForm, { onAdd: async () => ({}) });
  const at = (text) => {
    const index = html.indexOf(text);
    assert.notEqual(index, -1, `missing: ${text}`);
    return index;
  };
  assert.match(html, /<h3[^>]*>About them<\/h3>/);
  assert.match(html, /<h3[^>]*>Login account \(optional\)<\/h3>/);
  assert.ok(at("About them") < at(">Name") && at(">Name") < at("Login account (optional)"));
  assert.ok(at("Login account (optional)") < at("Their login username"));
  at("The name everyone in the family will see.");
  assert.match(html, /Only if they(&#x27;|')ve already signed up for Family Planner\./);
  assert.match(html, /Leave blank if they don(&#x27;|')t have a login\./);
  assert.match(html, /role="group"[^>]*aria-label="Member type"|aria-label="Member type"[^>]*role="group"/);
  at("Birth date (optional)");
});

test("the add-member button is not greyed out before anything is typed", () => {
  const html = render(AddMemberForm, { onAdd: async () => ({}) });
  const submit = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0];
  assert.ok(submit, "no submit button");
  assert.doesNotMatch(submit, /disabled/);
  assert.match(html, />Add member</);
});

test("the avatar picker's label uses the M3 type scale", () => {
  const html = render(AddMemberForm, { onAdd: async () => ({}) });
  assert.match(html, /<legend[^>]*class="[^"]*MuiTypography-bodySmall[^"]*"[^>]*>Avatar<\/legend>/);
});
