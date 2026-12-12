import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import DateField from "../shared/DateField.jsx";
import SwitchRow from "../shared/SwitchRow.jsx";
import TimeField from "../shared/TimeField.jsx";

/**
 * An event's When fields: the date, the start and an optional end time, and All day. `fields` is
 * `form.event` from useItemForm.
 */
export default function EventWhenFields({ fields, disabled }) {
  const {
    date, setDate, starts, setStarts, ends, setEnds, allDay, setAllDay, canAddEnd, toggleEndTime,
    dateRef, startsRef, endsRef,
  } = fields;
  return (
    <>
      <DateField
        label="Date"
        value={date}
        onValueChange={setDate}
        inputRef={dateRef}
        disabled={disabled}
        required
        fullWidth
      />
      {!allDay && (
        <>
          <Stack direction="row" sx={{ gap: 1 }}>
            <TimeField
              label="Starts"
              value={starts}
              onValueChange={setStarts}
              inputRef={startsRef}
              disabled={disabled}
              required
            />
            {ends !== null && (
              <TimeField
                label="Ends"
                value={ends}
                onValueChange={setEnds}
                inputRef={endsRef}
                disabled={disabled}
                required
              />
            )}
          </Stack>
          <Button
            type="button"
            variant="text"
            onClick={toggleEndTime}
            disabled={disabled || (ends === null && !canAddEnd)}
            sx={{ alignSelf: "flex-start" }}
          >
            {ends !== null ? "Remove end time" : "Add end time"}
          </Button>
        </>
      )}
      <SwitchRow label="All day" checked={allDay} onChange={setAllDay} disabled={disabled} />
    </>
  );
}
