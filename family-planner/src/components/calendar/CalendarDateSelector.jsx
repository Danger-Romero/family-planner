import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

/** Displays the available dates; the parent keeps track of the selected date. */
export default function CalendarDateSelector({ days, selectedDate, onSelect }) {
  return (
    <Box
      role="group"
      aria-label="Choose a date"
      sx={{ display: "flex", gap: 1, overflowX: "auto", p: 1 }}
    >
      {days.map((date, index) => {
        const selected = date.getTime() === selectedDate.getTime();

        return (
          <Button
            key={date.getTime()}
            type="button"
            shape="square"
            variant={selected ? "contained" : "outlined"}
            aria-pressed={selected}
            aria-label={date.toLocaleDateString(undefined, {
              dateStyle: "full",
            })}
            onClick={() => onSelect(date)}
            sx={{
              flexDirection: "column",
              flex: "1 0 80px",
              minHeight: 80,
            }}
          >
            <span>
              {index === 0
                ? "Today"
                : date.toLocaleDateString(undefined, {
                    weekday: "short",
                  })}
            </span>

            <span>
              {date.toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </span>
          </Button>
        );
      })}
    </Box>
  );
}
