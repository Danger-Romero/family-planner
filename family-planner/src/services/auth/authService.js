import Parse from "../core/parse.js";

function toUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.get("username"),
    email: user.get("email") ?? null,
  };
}

export function currentUser() {
  return toUser(Parse.User.current());
}

export function isInvalidSession(error) {
  return error?.code === Parse.Error.INVALID_SESSION_TOKEN;
}

/** An error that belongs to one field of the login form (`field`), shown under that field. */
function fieldError(field, message, options) {
  return Object.assign(new Error(message, options), { field });
}

// The SDK reports a server it can't reach as CONNECTION_FAILED, or, when the browser's own request
// fails, with no code and the browser's message: Chrome's, Safari's and Firefox's below. Other
// errors without a code come from the server (a wrong app key gives "unauthorized") and are kept.
const failedFetch = /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?)$/;

/**
 * Parse's error from logging in or signing up, in plain words, with the original as `cause`.
 * Errors it doesn't know are returned as they are, so unknown problems stay diagnosable.
 */
function plainAuthError(error) {
  if (!(error instanceof Parse.Error)) return error;
  const options = { cause: error };
  if (error.code === Parse.Error.OBJECT_NOT_FOUND) {
    return new Error("That username and password don't match an account. Check them and try again.", options);
  }
  if (error.code === Parse.Error.USERNAME_TAKEN) {
    return fieldError("username", "That username is taken. Try another, or log in if it's yours.", options);
  }
  if (error.code === Parse.Error.CONNECTION_FAILED || (error.code == null && failedFetch.test(error.message))) {
    return new Error("Couldn't reach Family planner. Check your internet connection and try again.", options);
  }
  return error;
}

export async function signUp(username, password) {
  const name = username.trim();
  if (!name || !password) throw new Error("Enter a username and password.");

  const user = new Parse.User();
  user.set("username", name);
  user.set("password", password);
  try {
    await user.signUp();
  } catch (error) {
    throw plainAuthError(error);
  }

  // Other signed-in accounts need to find this username to add it to a family.
  const acl = new Parse.ACL(user);
  acl.setPublicReadAccess(true);
  user.setACL(acl);

  try {
    await user.save();
  } catch (error) {
    const code = error.code == null ? "" : ` (${error.code})`;
    throw new Error(
      `Your account was created, but sharing permissions could not be saved. Back4App${code}: ${error.message || "Unknown error"}. Use Log in for this account instead of signing up again.`,
      { cause: error },
    );
  }

  return toUser(user);
}

export async function logIn(username, password) {
  try {
    return toUser(await Parse.User.logIn(username.trim(), password));
  } catch (error) {
    throw plainAuthError(error);
  }
}

export async function logOut() {
  try {
    await Parse.User.logOut();
  } catch (error) {
    // The SDK already cleared its local user. A deleted server session is logged out.
    if (!isInvalidSession(error)) throw error;
  }
}
