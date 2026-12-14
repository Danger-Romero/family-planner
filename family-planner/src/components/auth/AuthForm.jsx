import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { styled } from "@mui/material/styles";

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
 * It draws `form`, from useAuthForm (hooks/useAuthForm.js), which keeps the values and errors and
 * decides what happens on submit, so nothing typed is lost when the page draws the form again.
 */
export default function AuthForm({ form }) {
  const { mode, text, values, fieldErrors, error, pending, edit, inputRef, switchMode, handleSubmit } = form;

  // The field's error, else the mode's hint, else nothing.
  const helper = (field, hint = "") => fieldErrors[field] || hint || undefined;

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
        value={values.username}
        onChange={edit("username")}
        inputRef={inputRef("username")}
        autoComplete="username"
        error={Boolean(fieldErrors.username)}
        helperText={helper("username", text.usernameHint)}
        disabled={pending}
      />
      <TextField
        type="password"
        label="Password"
        value={values.password}
        onChange={edit("password")}
        inputRef={inputRef("password")}
        autoComplete={text.passwordAutoComplete}
        error={Boolean(fieldErrors.password)}
        helperText={helper("password", text.passwordHint)}
        disabled={pending}
      />
      {mode === "signUp" && (
        <TextField
          type="password"
          label="Password again"
          value={values.passwordAgain}
          onChange={edit("passwordAgain")}
          inputRef={inputRef("passwordAgain")}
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
