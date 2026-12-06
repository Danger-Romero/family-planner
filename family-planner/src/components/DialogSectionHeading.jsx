import Typography from "@mui/material/Typography";

/** A section's heading inside the dialog, like "When" or "Family". */
export default function DialogSectionHeading({ id, children }) {
  return (
    <Typography id={id} variant="titleSmall" component="h3">
      {children}
    </Typography>
  );
}
