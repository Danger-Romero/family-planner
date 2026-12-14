import TextField from "@mui/material/TextField";

/** A controlled native date input, shared by tasks and events. */
export default function DateField({ value, onValueChange, ...props }) {
  return (
    <TextField
      type="date"
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      slotProps={{ inputLabel: { shrink: true } }}
      {...props}
    />
  );
}
