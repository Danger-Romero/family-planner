import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// The login page's markup when it opens, drawn by the server with the app's theme. The server has
// no window, so this is the phone layout (no card); typing, switching and errors need a browser.
let vite;
let AuthPage;
let theme;

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  AuthPage = (await vite.ssrLoadModule("/src/pages/AuthPage.jsx")).default;
  theme = (await vite.ssrLoadModule("/src/theme/index.js")).theme;
});
after(async () => { await vite?.close(); });

function render(Component, props) {
  return renderToStaticMarkup(React.createElement(ThemeProvider, { theme }, React.createElement(Component, props)));
}

test("the page starts in log-in mode, with nothing greyed out", () => {
  const html = render(AuthPage, { onAuthenticated: () => {} });
  assert.match(html, /<h1[^>]*>Family planner<\/h1>/);
  assert.match(html, /Plan together with your family\./);
  assert.match(html, /aria-label="Log in or sign up"/);
  assert.match(html, /<button(?=[^>]*aria-pressed="true")(?=[^>]*value="logIn")[^>]*>/);
  // React writes the attribute as autoComplete; HTML attribute names ignore case.
  assert.match(html, /autocomplete="username"/i);
  assert.match(html, /autocomplete="current-password"/i);
  assert.doesNotMatch(html, /new-password|Password again/);
  assert.match(html, /<button[^>]*type="submit"[^>]*>Log in/);
  assert.doesNotMatch(html, /disabled=""/);
  assert.doesNotMatch(html, /role="alert"/);
  // The status region is there from the start, empty until something is waiting.
  assert.match(html, /<span[^>]*role="status"[^>]*><\/span>/);
});
