import { useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import { dateInput } from "../../services/planning/today.js";

// Safari needs a rendered date input to open its picker.
const DatePickerInput = styled("input")({
  position: "absolute",
  left: 0,
  bottom: 0,
  width: "100%",
  boxSizing: "border-box",
  opacity: 0,
  pointerEvents: "none",
});

/** Displays the available dates; the parent keeps track of the selected date. */
export default function CalendarDateSelector({ days, selectedDate, onSelect }) {
  const dateInputRef = useRef(null);

  function handleDateChange(event) {
    const value = event.target.value;
    if (value) onSelect(new Date(`${value}T00:00:00`));
  }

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

      <Box sx={{ position: "relative", flex: "1 0 80px" }}>
        <Button
          type="button"
          shape="square"
          variant="outlined"
          onClick={() => dateInputRef.current.showPicker()}
          sx={{ width: "100%", minHeight: 80 }}
        >
          More…
        </Button>

        <DatePickerInput
          ref={dateInputRef}
          type="date"
          value={dateInput(selectedDate)}
          onChange={handleDateChange}
          tabIndex={-1}
          aria-hidden="true"
        />
      </Box>
    </Box>
  );
}
