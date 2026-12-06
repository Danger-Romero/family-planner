import Typography from "@mui/material/Typography";

/** A small line of explanation under a field or a setting. */
const Hint = ({ children, sx }) => (
  <Typography variant="bodySmall" sx={{ color: "text.secondary", ...sx }}>
    {children}
  </Typography>
);
