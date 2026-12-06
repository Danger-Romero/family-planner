import Typography from "@mui/material/Typography";

/** A small line of explanation under a field or a setting. */
export default function Hint({ children, sx }) {
  return (
    <Typography variant="bodySmall" sx={{ color: "text.secondary", ...sx }}>
      {children}
    </Typography>
  );
}
