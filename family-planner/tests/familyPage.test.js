import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { createServer } from "vite";

// Vite compiles the actual JSX; rendering runs locally without a browser or network listener.
// Effects don't run here, so members stay "Loading" and nothing is fetched.
let vite;
// The app's own theme, which maps the M3 variants to elements (bodyLarge to <p>, and so on).
let FamilyPage, Member, theme, familyFormErrors;
const noop = () => {};
const user = { username: "ya" };

before(async () => {
  vite = await createServer({
    logLevel: "silent", appType: "custom", server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  [FamilyPage, Member] = await Promise.all(
    ["/src/pages/FamilyPage.jsx", "/src/components/family/Member.jsx"]
      .map(async (path) => (await vite.ssrLoadModule(path)).default),
  );
  ({ theme } = await vite.ssrLoadModule("/src/theme/index.js"));
  ({ familyFormErrors } = await vite.ssrLoadModule("/src/components/family/familyFormErrors.js"));
});
after(async () => { await vite?.close(); });

// React separates neighbouring text with <!-- --> on the server; removed so the text can be matched.
function render(props, Component = FamilyPage) {
  return renderToStaticMarkup(
    React.createElement(ThemeProvider, { theme },
      React.createElement(MemoryRouter, null, React.createElement(Component, props))),
  ).replaceAll("<!-- -->", "");
}

const withFamily = {
  user, member: { id: "m", name: "Ya", memberType: "adult" }, family: { id: "f", name: "Spicy" },
  onCreate: noop, onLogout: noop, loggingOut: false,
};
const withoutFamily = { user, member: null, family: null, onCreate: noop, onLogout: noop, loggingOut: false };

// An element with this tag, styled with this M3 type-scale variant, whose text starts with `text`.
const styled = (tag, variant, text) =>
  new RegExp(`<${tag}[^>]*class="[^"]*MuiTypography-${variant}[^"]*"[^>]*>${text}`);

// A heading of this level with this text, styled with this M3 type-scale variant.
const heading = (level, variant, text) =>
  new RegExp(`<h${level}[^>]*class="[^"]*MuiTypography-${variant}[^"]*"[^>]*>${text}</h${level}>`);

test("the family page headings use the M3 type scale", () => {
  const html = render(withFamily);
  assert.match(html, heading(1, "headlineMedium", "Spicy"));
  assert.match(html, heading(2, "titleLarge", "Members"));
});

test("the no-family heading uses the M3 type scale", () => {
  const html = render(withoutFamily);
  assert.match(html, heading(1, "headlineMedium", "Your family"));
});

test("the family page text uses the M3 body styles", () => {
  const html = render(withFamily);
  assert.match(html, styled("p", "bodyLarge", "You are Ya \\(adult\\)\\."));
  assert.match(html, styled("p", "bodyMedium", "Loading members\\.\\.\\."));
  assert.match(html, styled("p", "bodyMedium", "Signed in as ya\\."));
});

test("the no-family view uses the M3 body styles and theme text fields", () => {
  const html = render(withoutFamily);
  assert.match(html, styled("p", "bodyLarge", "Create a family, or ask an adult"));
  assert.match(html, styled("p", "bodyLarge", "If someone has just added you"));
  assert.match(html, styled("p", "bodyMedium", "Creating a family makes you its first adult member\\."));
  // Two MUI outlined text fields, not plain inputs.
  assert.equal(html.match(/<input[^>]*class="[^"]*MuiOutlinedInput-input/g)?.length, 2);
  assert.match(html, /<label[^>]*>Family name/);
  assert.match(html, /<label[^>]*>Your name/);
});

test("member rows use the M3 body style", () => {
  const html = render({ member: { id: "c", name: "Mini", memberType: "child", user: null } }, Member);
  assert.match(html, styled("span", "bodyLarge", "Mini \\(child\\) — no login account"));
});

test("the create-family button is not greyed out before anything is typed", () => {
  const html = render(withoutFamily);
  const submit = html.match(/<button[^>]*type="submit"[^>]*>/)?.[0];
  assert.ok(submit, "no submit button");
  assert.doesNotMatch(submit, /disabled/);
  assert.match(html, />Create family</);
  assert.match(html, /The name everyone in the family will see\./);
});

test("an empty create-family form says which fields are missing", () => {
  const nameMissing = "Enter a name for your family.";
  const memberNameMissing = "Enter the name the family will see.";
  assert.deepEqual(familyFormErrors("", ""), { name: nameMissing, memberName: memberNameMissing });
  assert.deepEqual(familyFormErrors("   ", "Ya"), { name: nameMissing, memberName: "" });
  assert.deepEqual(familyFormErrors("Spicy", " "), { name: "", memberName: memberNameMissing });
  assert.deepEqual(familyFormErrors("Spicy", "Ya"), { name: "", memberName: "" });
});
