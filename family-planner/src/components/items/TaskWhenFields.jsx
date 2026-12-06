import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import DateField from "../DateField.jsx";
import Hint from "../Hint.jsx";
import TimeField from "../TimeField.jsx";

              <>
                {taskDate !== null && (
                  // Side by side when each gets 160px; otherwise one under the other.
                  <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
                    <DateField
                      label="Date"
                      value={taskDate}
                      onValueChange={setTaskDate}
                      inputRef={dateRef}
                      disabled={saving}
                      required
                      sx={{ flex: "1 1 160px", minWidth: 0 }}
                    />
                    {time !== null && (
                      <TimeField
                        label="Deadline"
                        value={time}
                        onValueChange={setTime}
                        inputRef={timeRef}
                        disabled={saving}
                        required
                        sx={{ flex: "1 1 160px", minWidth: 0 }}
                      />
                    )}
                  </Stack>
                )}
                <Stack sx={{ gap: 1 }}>
                  <Hint>
                    {taskDate === null
                      ? "No due date. This task goes under Anytime."
                      : time !== null
                        ? "Due at the selected time."
                        : "Without a time, it's due at the end of the day."}
                  </Hint>
                  <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
                    <Button
                      type="button"
                      variant="text"
                      onClick={toggleTaskDate}
                      disabled={saving}
                    >
                      {taskDate !== null ? "Remove date" : "Add date"}
                    </Button>
                    {taskDate !== null && (
                      <Button
                        type="button"
                        variant="text"
                        onClick={toggleTaskTime}
                        disabled={saving || (time === null && !taskDate)}
                      >
                        {time !== null ? "Remove time" : "Add time"}
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </>
