import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import DateField from "../DateField.jsx";
import SwitchRow from "../SwitchRow.jsx";
import TimeField from "../TimeField.jsx";

              <>
                <DateField
                  label="Date"
                  value={date}
                  onValueChange={setDate}
                  inputRef={dateRef}
                  disabled={saving}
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
                        disabled={saving}
                        required
                      />
                      {ends !== null && (
                        <TimeField
                          label="Ends"
                          value={ends}
                          onValueChange={setEnds}
                          inputRef={endsRef}
                          disabled={saving}
                          required
                        />
                      )}
                    </Stack>
                    <Button
                      type="button"
                      variant="text"
                      onClick={toggleEndTime}
                      disabled={saving || (ends === null && !canAddEnd)}
                      sx={{ alignSelf: "flex-start" }}
                    >
                      {ends !== null ? "Remove end time" : "Add end time"}
                    </Button>
                  </>
                )}
                <SwitchRow label="All day" checked={allDay} onChange={setAllDay} disabled={saving} />
              </>
