import assert from "node:assert/strict";
import test from "node:test";
import { authModeText, checkAuthFields, noAuthErrors } from "../src/utilities/authForm.js";

const filled = { username: "maya", password: "sunflower7", passwordAgain: "sunflower7" };

test("a filled-in form has no errors in either mode", () => {
  assert.deepEqual(checkAuthFields("logIn", filled), noAuthErrors);
  assert.deepEqual(checkAuthFields("signUp", filled), noAuthErrors);
});

test("empty fields are named in each mode's words", () => {
  assert.deepEqual(checkAuthFields("logIn", { username: "  ", password: "", passwordAgain: "" }),
    { username: "Enter your username.", password: "Enter your password.", passwordAgain: "" });
  assert.deepEqual(checkAuthFields("signUp", { username: "", password: "", passwordAgain: "" }),
    { username: "Choose a username.", password: "Choose a password.", passwordAgain: "" });
});

test("a password made of spaces is still a password", () => {
  assert.deepEqual(checkAuthFields("logIn", { ...filled, password: "   " }), noAuthErrors);
});

test("sign-up catches a mistyped second password, log-in ignores it", () => {
  assert.deepEqual(checkAuthFields("signUp", { ...filled, passwordAgain: "sunflower" }),
    { ...noAuthErrors, passwordAgain: "The passwords don't match. Type it again." });
  assert.deepEqual(checkAuthFields("logIn", { ...filled, passwordAgain: "anything" }), noAuthErrors);
  // Without a password yet, only the password itself is reported.
  assert.equal(checkAuthFields("signUp", { ...filled, password: "", passwordAgain: "x" }).passwordAgain, "");
});

test("each mode has its own button, hints and password autocomplete", () => {
  assert.deepEqual(authModeText.logIn, {
    submit: "Log in", pending: "Logging in...", failed: "Could not log in. Please try again.",
    passwordAutoComplete: "current-password", usernameHint: "", passwordHint: "",
    emptyUsername: "Enter your username.", emptyPassword: "Enter your password.",
  });
  assert.deepEqual(authModeText.signUp, {
    submit: "Sign up", pending: "Signing up...", failed: "Could not sign up. Please try again.",
    passwordAutoComplete: "new-password",
    usernameHint: "Your family adds you by this name.",
    passwordHint: "It can't be reset, so pick one you'll remember.",
    emptyUsername: "Choose a username.", emptyPassword: "Choose a password.",
  });
});
