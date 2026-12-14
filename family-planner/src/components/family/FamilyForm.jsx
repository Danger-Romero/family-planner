import { useRef, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { familyFormErrors } from "./familyFormErrors.js";

/**
 * Creates a family with the signed-in account as its first adult. Like AddMemberForm, the button is
 * only disabled while saving: pressing it with a field empty says so under that field.
 */
export default function FamilyForm({ onCreate }) {
  const [name, setName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ name: "", memberName: "" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const inputs = useRef({});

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
    const errors = familyFormErrors(name, memberName);
    setFieldErrors(errors);
    const firstMissing = ["name", "memberName"].find((field) => errors[field]);
    if (firstMissing) {
      inputs.current[firstMissing]?.focus();
      return;
    }

    setPending(true);
    try {
      await onCreate(name.trim(), memberName.trim());
      setName("");
      setMemberName("");
    } catch (error) {
      setError(error.message || "Could not create the family. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Stack component="form" onSubmit={handleSubmit} noValidate spacing={2} sx={{ maxWidth: 480, mt: 3 }}>
      <TextField
        label="Family name"
        value={name}
        onChange={edit("name", setName)}
        inputRef={(node) => { inputs.current.name = node; }}
        error={Boolean(fieldErrors.name)}
        helperText={fieldErrors.name || undefined}
        disabled={pending}
        required
      />
      <TextField
        label="Your name"
        value={memberName}
        onChange={edit("memberName", setMemberName)}
        inputRef={(node) => { inputs.current.memberName = node; }}
        error={Boolean(fieldErrors.memberName)}
        helperText={fieldErrors.memberName || "The name everyone in the family will see."}
        disabled={pending}
        required
      />
      <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
        Creating a family makes you its first adult member.
      </Typography>
      <div>
        <Button type="submit" variant="tonal" size="xsmall" disabled={pending}>
          {pending ? "Creating family..." : "Create family"}
        </Button>
      </div>
      {error && (
        <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main" }}>
          {error}
        </Typography>
      )}
    </Stack>
  );
}
