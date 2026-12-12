import { useId } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ItemCard from "./ItemCard.jsx";

/**
 * A titled list of item cards; `cards` is what each ItemCard gets besides its item. Without items
 * it shows `empty`, or nothing at all.
 */
export function Section({ title, items, cards, empty }) {
  const id = useId();
  if (items.length === 0 && !empty) return null;
  return (
    <Box component="section" aria-labelledby={id} sx={{ mb: 3 }}>
      <Typography id={id} variant="titleLarge" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {items.length === 0 ? (
        <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
          {empty}
        </Typography>
      ) : (
        // role="list": Safari drops the list semantics of a list without bullets.
        <Stack component="ul" role="list" sx={{ listStyle: "none", m: 0, p: 0, gap: 1 }}>
          {items.map((item) => <ItemCard key={item.id} item={item} {...cards} />)}
        </Stack>
      )}
    </Box>
  );
}
