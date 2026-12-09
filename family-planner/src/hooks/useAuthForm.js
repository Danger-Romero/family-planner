import { useEffect, useRef, useState } from "react";
import { authModeText, checkAuthFields, noAuthErrors } from "../utilities/authForm.js";

/**
 * The login form's state and behaviour, kept by the page so it survives AuthForm being drawn again
 * (the page swaps the card for a plain layout when the window crosses the phone width, for example
 * when a phone is rotated).
 *
 * As in the Add member form, the button is only greyed out while waiting (`pending`). Submitting
 * with a field missing, or with two different passwords, puts the message in `fieldErrors` and the
 * focus on that field. Switching modes keeps what was typed and clears the errors.
 *
 * `onSubmit(mode, { username, password })` logs in or signs up ("logIn" or "signUp"), with the
 * username trimmed. If it throws an error with a `field` ("username", "password" or
 * "passwordAgain"), the message goes in `fieldErrors`; any other error goes in `error`.
 */
export default function useAuthForm(onSubmit) {
  const [mode, setMode] = useState("logIn");
  const [values, setValues] = useState({ username: "", password: "", passwordAgain: "" });
  const [fieldErrors, setFieldErrors] = useState(noAuthErrors);
  // An error that belongs to no field, shown under the button.
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const inputs = useRef({});
  // The fields are disabled while waiting, so a field with an error is focused once waiting ends.
  const focusAfterSave = useRef(null);
  const text = authModeText[mode];

  useEffect(() => {
    if (pending || !focusAfterSave.current) return;
    inputs.current[focusAfterSave.current]?.focus();
    focusAfterSave.current = null;
  }, [pending]);

  /** An onChange for `field` that also clears its error. A new password also clears the mismatch. */
  function edit(field) {
    return (event) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      setFieldErrors((current) => ({
        ...current,
        [field]: "",
        ...(field === "password" && { passwordAgain: "" }),
      }));
    };
  }

  /** A ref for `field`'s input, so it can be focused. */
  function inputRef(field) {
    return (node) => { inputs.current[field] = node; };
  }

  /** The mode switch's onChange. Tapping the mode that's on keeps it (MUI would turn it off). */
  function switchMode(_, value) {
    if (!value) return;
    setMode(value);
    setFieldErrors(noAuthErrors);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const found = checkAuthFields(mode, values);
    const first = Object.keys(noAuthErrors).find((field) => found[field]);
    if (first) {
      setFieldErrors(found);
      inputs.current[first]?.focus();
      return;
    }
    setFieldErrors(noAuthErrors);
    setPending(true);
    try {
      await onSubmit(mode, { username: values.username.trim(), password: values.password });
    } catch (failure) {
      if (failure.field && Object.hasOwn(noAuthErrors, failure.field)) {
        setFieldErrors({ ...noAuthErrors, [failure.field]: failure.message });
        focusAfterSave.current = failure.field;
      } else {
        setError(failure.message || text.failed);
      }
    } finally {
      setPending(false);
    }
  }

  return { mode, text, values, fieldErrors, error, pending, edit, inputRef, switchMode, handleSubmit };
}
