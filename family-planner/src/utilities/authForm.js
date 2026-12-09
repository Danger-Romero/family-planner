// The login page's two modes: the words each one uses, and the checks made before anything is sent.
// Plain JavaScript with no React and no Parse, so it can be tested on its own (tests/authForm.test.js).

/** No errors: one entry per field, in the order the fields appear (and are focused). */
export const noAuthErrors = Object.freeze({ username: "", password: "", passwordAgain: "" });

/**
 * What changes between Log in and Sign up: the button's label and its label while waiting, the
 * message for a failure with no message of its own, the password's autocomplete (so password
 * managers fill in a saved password, or offer a new one), the hints under the fields ("" for none)
 * and the messages for empty fields.
 */
export const authModeText = {
  logIn: {
    submit: "Log in",
    pending: "Logging in...",
    failed: "Could not log in. Please try again.",
    passwordAutoComplete: "current-password",
    usernameHint: "",
    passwordHint: "",
    emptyUsername: "Enter your username.",
    emptyPassword: "Enter your password.",
  },
  signUp: {
    submit: "Sign up",
    pending: "Signing up...",
    failed: "Could not sign up. Please try again.",
    passwordAutoComplete: "new-password",
    usernameHint: "Your family adds you by this name.",
    // Accounts have no email, so a forgotten password can't be reset.
    passwordHint: "It can't be reset, so pick one you'll remember.",
    emptyUsername: "Choose a username.",
    emptyPassword: "Choose a password.",
  },
};

/**
 * The errors to show before sending the form in `mode` ("logIn" or "signUp"): a message per field,
 * "" for a field that's fine. A username of only spaces is empty; a password is empty only when
 * nothing was typed, since spaces can be part of one. Signing up also needs the password typed the
 * same way twice; that is only checked once there is a password.
 */
export function checkAuthFields(mode, { username, password, passwordAgain }) {
  const text = authModeText[mode];
  return {
    username: username.trim() ? "" : text.emptyUsername,
    password: password ? "" : text.emptyPassword,
    passwordAgain: mode === "signUp" && password && passwordAgain !== password
      ? "The passwords don't match. Type it again."
      : "",
  };
}
