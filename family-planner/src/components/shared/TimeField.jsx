import TextField from "@mui/material/TextField";

/** A controlled native time input, shared by tasks and events. */
export default function TimeField({ value, onValueChange, sx, ...props }) {
  return (
    <TextField
      type="time"
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      slotProps={{ inputLabel: { shrink: true } }}
      sx={{ flex: "1 1 0", minWidth: 0, ...sx }}
      {...props}
    />
  );
}
