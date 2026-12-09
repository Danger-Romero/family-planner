import { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { styled } from "@mui/material/styles";
import { authModeText, checkAuthFields, noAuthErrors } from "../../utilities/authForm.js";

// Read by screen readers, not shown: the button's label already says what's happening.
const ScreenReaderOnly = styled("span")({
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});

/**
 * Logging in and signing up, one mode at a time: the Log in | Sign up switch picks the mode, and
 * signing up asks for the password twice, since a forgotten one can't be reset.
 *
 * As in the Add member form, the button is only greyed out while waiting. Pressing it with a field
 * missing, or with two different passwords, says so under that field and puts the focus there.
 * Switching modes keeps what was typed and clears the errors.
 *
 * `onSubmit(mode, { username, password })` logs in or signs up ("logIn" or "signUp"), with the
 * username trimmed. If it throws an error with a `field` ("username", "password" or
 * "passwordAgain"), the message goes under that field; any other error goes under the button.
 */
export default function AuthForm({ onSubmit }) {
  const [mode, setMode] = useState("logIn");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordAgain, setPasswordAgain] = useState("");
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

  // An onChange that also clears that field's error. A new password also clears the mismatch.
  function edit(field, setValue) {
    return (event) => {
      setValue(event.target.value);
      setFieldErrors((current) => ({
        ...current,
        [field]: "",
        ...(field === "password" && { passwordAgain: "" }),
      }));
    };
  }

  function switchMode(_, value) {
    // Tapping the mode that's on keeps it (MUI would turn it off).
    if (!value) return;
    setMode(value);
    setFieldErrors(noAuthErrors);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const found = checkAuthFields(mode, { username, password, passwordAgain });
    const first = Object.keys(noAuthErrors).find((field) => found[field]);
    if (first) {
      setFieldErrors(found);
      inputs.current[first]?.focus();
      return;
    }
    setFieldErrors(noAuthErrors);
    setPending(true);
    try {
      await onSubmit(mode, { username: username.trim(), password });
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

  // The field's error, else the mode's hint, else nothing.
  const helper = (field, hint = "") => fieldErrors[field] || hint || undefined;
  const ref = (field) => (node) => { inputs.current[field] = node; };

  return (
    <Stack component="form" onSubmit={handleSubmit} noValidate spacing={2}>
      <ToggleButtonGroup
        exclusive
        fullWidth
        aria-label="Log in or sign up"
        value={mode}
        onChange={switchMode}
        disabled={pending}
      >
        <ToggleButton value="logIn">Log in</ToggleButton>
        <ToggleButton value="signUp">Sign up</ToggleButton>
      </ToggleButtonGroup>
      <TextField
        label="Username"
        value={username}
        onChange={edit("username", setUsername)}
        inputRef={ref("username")}
        autoComplete="username"
        error={Boolean(fieldErrors.username)}
        helperText={helper("username", text.usernameHint)}
        disabled={pending}
      />
      <TextField
        type="password"
        label="Password"
        value={password}
        onChange={edit("password", setPassword)}
        inputRef={ref("password")}
        autoComplete={text.passwordAutoComplete}
        error={Boolean(fieldErrors.password)}
        helperText={helper("password", text.passwordHint)}
        disabled={pending}
      />
      {mode === "signUp" && (
        <TextField
          type="password"
          label="Password again"
          value={passwordAgain}
          onChange={edit("passwordAgain", setPasswordAgain)}
          inputRef={ref("passwordAgain")}
          autoComplete="new-password"
          error={Boolean(fieldErrors.passwordAgain)}
          helperText={helper("passwordAgain")}
          disabled={pending}
        />
      )}
      <Button type="submit" variant="contained" fullWidth disabled={pending}>
        {pending ? text.pending : text.submit}
      </Button>
      {error && (
        <Typography role="alert" variant="bodyMedium" component="p" sx={{ color: "error.main", m: 0 }}>
          {error}
        </Typography>
      )}
      <ScreenReaderOnly role="status">{pending ? text.pending : ""}</ScreenReaderOnly>
    </Stack>
  );
}
