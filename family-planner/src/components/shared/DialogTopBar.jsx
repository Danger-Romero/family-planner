import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/** The bar at the top of each view: a button at the start, the view's title, a button at the end. */
export default function DialogTopBar({ titleId, titleRef, title, start, end }) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", gap: 1, px: 1.5, minHeight: 64, borderBottom: 1, borderColor: "divider" }}
    >
      <Box sx={{ flex: "1 1 0", display: "flex" }}>{start}</Box>
      {/* Focusable, so moving to this view can move the focus here. */}
      <Typography
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        variant="titleLarge"
        component="h2"
        sx={{ textAlign: "center", outline: "none" }}
      >
        {title}
      </Typography>
      <Box sx={{ flex: "1 1 0", display: "flex", justifyContent: "flex-end" }}>{end}</Box>
    </Stack>
  );
}
