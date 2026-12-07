import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";

/** A setting with its label at the start and a switch at the end, like "All day". */
export default function SwitchRow({ label, checked, onChange, disabled }) {
  return (
    <FormControlLabel
      label={label}
      labelPlacement="start"
      control={<Switch checked={checked} onChange={(event) => onChange(event.target.checked)} />}
      disabled={disabled}
      sx={{ display: "flex", mx: 0, gap: 2, justifyContent: "space-between" }}
    />
  );
}
