import Typography from "@mui/material/Typography";

/** A section's heading inside the dialog, like "When" or "Family". */
const Heading = ({ id, children }) => (
  <Typography id={id} variant="titleSmall" component="h3">
    {children}
  </Typography>
);
