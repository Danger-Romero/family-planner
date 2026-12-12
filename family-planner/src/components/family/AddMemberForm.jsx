import { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import AvatarPicker from "./AvatarPicker.jsx";

// The fields an error from addMember can belong to (its `field`), each shown under its field.
const noFieldErrors = { name: "", username: "", birthDate: "" };

/**
 * Adds a family member. "About them" is the person as the family sees them; "Login account" links
 * an account that has already signed up, and is optional. The button is only disabled while saving:
 * pressing it with an empty name says so under Name instead.
 *
 * `onAdd(values)` saves the member and resolves to `{ member, alreadyInFamily }`.
 */
export default function AddMemberForm({ onAdd }) {
  const [name, setName] = useState("");
  const [memberType, setMemberType] = useState("child");
  const [username, setUsername] = useState("");
  const [birthDate, setBirthDate] = useState("");
  // "" for the initial, or an icon name from avatars.js.
  const [avatarIcon, setAvatarIcon] = useState("");
  const [fieldErrors, setFieldErrors] = useState(noFieldErrors);
  // An error that belongs to no field, shown by the button.
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const inputs = useRef({});
  // The fields are disabled while saving, so a field with an error is focused once saving ends.
  const focusAfterSave = useRef(null);

  useEffect(() => {
    if (pending || !focusAfterSave.current) return;
    inputs.current[focusAfterSave.current]?.focus();
    focusAfterSave.current = null;
  }, [pending]);

  // An onChange that also clears that field's error.
  function edit(field, setValue) {
    return (event) => {
      setValue(event.target.value);
      setFieldErrors((current) => ({ ...current, [field]: "" }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setSuccess("");
    if (!name.trim()) {
      setFieldErrors({ ...noFieldErrors, name: "Enter the name the family will see." });
      inputs.current.name?.focus();
      return;
    }
    setFieldErrors(noFieldErrors);
    setPending(true);
    try {
      const { member, alreadyInFamily } = await onAdd({ name, memberType, username, birthDate, avatarIcon });
      setSuccess(
        alreadyInFamily
          ? `${username.trim()} is already in the family as ${member.name}, so nothing new was added.`
          : `${member.name} was added to the family.`,
      );
      setName("");
      setUsername("");
      setBirthDate("");
      setMemberType("child");
      setAvatarIcon("");
    } catch (error) {
      if (error.field && Object.hasOwn(noFieldErrors, error.field)) {
        setFieldErrors({ ...noFieldErrors, [error.field]: error.message });
        focusAfterSave.current = error.field;
      } else {
        setError(error.message || "Could not add the member.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Stack component="form" onSubmit={handleSubmit} noValidate spacing={2} sx={{ maxWidth: 480 }}>
      <Typography variant="titleMedium" component="h3">
        About them
      </Typography>
      <TextField
        label="Name"
        value={name}
        onChange={edit("name", setName)}
        inputRef={(node) => { inputs.current.name = node; }}
        error={Boolean(fieldErrors.name)}
        helperText={fieldErrors.name || "The name everyone in the family will see."}
        disabled={pending}
        required
      />
      <AvatarPicker name={name} value={avatarIcon} onChange={setAvatarIcon} disabled={pending} />
      <ToggleButtonGroup
        exclusive
        fullWidth
        aria-label="Member type"
        value={memberType}
        // Tapping the type that's on keeps it (MUI would turn it off).
        onChange={(_, value) => value && setMemberType(value)}
        disabled={pending}
        // Both buttons are always pills, not the theme's M3 Expressive shape (8px inner corners
        // next to the selected pill), so the button that's off looks the same as the one that's on.
        sx={{
          "&& .MuiToggleButton-root": {
            "--m3-toggle-start": "var(--m3-toggle-outer)",
            "--m3-toggle-end": "var(--m3-toggle-outer)",
          },
        }}
      >
        <ToggleButton value="child">Child</ToggleButton>
        <ToggleButton value="adult">Adult</ToggleButton>
      </ToggleButtonGroup>
      <TextField
        type="date"
        label="Birth date (optional)"
        value={birthDate}
        onChange={edit("birthDate", setBirthDate)}
        inputRef={(node) => { inputs.current.birthDate = node; }}
        error={Boolean(fieldErrors.birthDate)}
        helperText={fieldErrors.birthDate || undefined}
        slotProps={{ inputLabel: { shrink: true } }}
        disabled={pending}
      />

      <Stack spacing={0.5} sx={{ pt: 1 }}>
        <Typography variant="titleMedium" component="h3">
          Login account (optional)
        </Typography>
        <Typography variant="bodySmall" component="p" sx={{ color: "text.secondary", m: 0 }}>
          Only if they've already signed up for Family Planner.
        </Typography>
      </Stack>
      <TextField
        label="Their login username"
        value={username}
        onChange={edit("username", setUsername)}
        inputRef={(node) => { inputs.current.username = node; }}
        error={Boolean(fieldErrors.username)}
        helperText={fieldErrors.username || "Leave blank if they don't have a login."}
        disabled={pending}
        autoComplete="off"
      />

      <div>
        <Button type="submit" variant="contained" size="small" disabled={pending}>
          {pending ? "Adding member..." : "Add member"}
        </Button>
      </div>
      {error && (
        <Typography role="alert" variant="bodyMedium" component="p" sx={{ color: "error.main", m: 0 }}>
          {error}
        </Typography>
      )}
      {success && (
        <Typography role="status" variant="bodyMedium" component="p" sx={{ m: 0 }}>
          {success}
        </Typography>
      )}
    </Stack>
  );
}
