import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useId, useRef, useState } from "react";
import {
  URGENT_WITHIN_HOURS, dateInput, fitsItemForm, readItemForm, rolesOf, spanLabel,
} from "../../services/planning/today.js";
import { scheme, stateLayer, withOpacity } from "../../theme/m3";
import People from "../assignments/People.jsx";
import PeoplePicker from "../assignments/PeoplePicker.jsx";
import DateField from "../DateField.jsx";
import DialogSectionHeading from "../DialogSectionHeading.jsx";
import DialogTopBar from "../DialogTopBar.jsx";
import Hint from "../Hint.jsx";
import SwitchRow from "../SwitchRow.jsx";
import TimeField from "../TimeField.jsx";
import {
  canAddEndTime, checkItemForm, endTimeAfter, initialItemFields, itemFormInput, withRole,
} from "../../utilities/itemForm.js";

/**
 * Adding a task or an event, and changing a task or an event: the wireframe's "New task / event" screen, with
 * "Who is involved?" as a second view. Full screen on a phone, a dialog on larger screens.
 *
 * - The main view: Task or Event (only when adding), the title, when (a task's date and deadline,
 *   or an event's date, start and end, or all day), "Mark as important" (tasks), a People row
 *   that opens the second view, and Delete (when changing an item and given `onDelete`). An event
 *   that runs over more than one day only shows its times, and keeps them (see fitsItemForm).
 * - "Who is involved?": each member is not involved, responsible or attending. Done keeps the
 *   changes, Back (and Escape) drops them.
 *
 * `item` is the task or event to change (null to add one), `assignments` its { member, role }
 * pairs, and `memberId` who is signed in. The fields start from `item` when the dialog is mounted,
 * so give it a new `key` each time it opens.
 *
 * Saving calls `onSave(values)` with the values from readItemForm (services/planning/today.js): a task's
 * { kind, title, dueAt, manuallyUrgent, assignments } or an event's { kind, title, startsAt,
 * endsAt, allDay, assignments }. The dialog waits for it, and if it throws, shows the error and
 * stays open. Closing it is up to the parent (`onClose`, and after a save).
 *
 * Delete calls `onDelete()`, and closing is up to the parent here too. `onExited()` is called once
 * the dialog has closed and faded out.
 */
export default function ItemDialog({
  open, item = null, members = [], assignments = [], memberId, onSave, onClose, onDelete, onExited,
}) {
  const titleId = useId();
  const whenId = useId();
  const importantId = useId();
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down("sm"), { noSsr: true });

  const [initial] = useState(() => initialItemFields(item));
  const [kind, setKind] = useState(initial.kind);
  const [title, setTitle] = useState(initial.title);
  const [date, setDate] = useState(initial.date);
  // taskDate, time and ends are null when removed, and "" when shown but empty.
  const [taskDate, setTaskDate] = useState(initial.taskDate);
  const [time, setTime] = useState(initial.time);
  const [starts, setStarts] = useState(initial.starts);
  const [ends, setEnds] = useState(initial.ends);
  const [allDay, setAllDay] = useState(initial.allDay);
  const [important, setImportant] = useState(initial.important);
  const [visibility, setVisibility] = useState(initial.visibility);
  const canChangePrivacy = !item || item.createdBy === memberId;
  const [roles, setRoles] = useState(() => rolesOf(assignments));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // "Who is involved?" edits a copy of `roles`, kept with Done.
  const [picking, setPicking] = useState(null);
  const peopleTitleRef = useRef(null);
  const peopleRowRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    // Move the focus with the view (not when the dialog opens).
    if (!moved.current) return;
    (picking ? peopleTitleRef : peopleRowRef).current?.focus();
  }, [picking]);
  const showPicker = (next) => {
    moved.current = true;
    setPicking(next);
  };

  // A half-typed date or time reads as "", so ask the fields themselves.
  const dateRef = useRef(null);
  const timeRef = useRef(null);
  const startsRef = useRef(null);
  const endsRef = useRef(null);

  const heading = `${item ? "Edit" : "New"} ${kind}`;
  const isTask = kind === "task";
  // The fields can't hold an event that runs over more than one day, so it keeps its times.
  const keptTimes = fitsItemForm(item) ? null : item;

  const canAddEnd = canAddEndTime(starts);

  function toggleEndTime() {
    if (ends !== null) {
      setEnds(null);
      return;
    }
    if (!canAddEnd) return;
    setEnds(endTimeAfter(starts));
  }

  function toggleTaskDate() {
    if (taskDate !== null) {
      setTaskDate(null);
      setTime(null);
      return;
    }
    setTaskDate(dateInput(new Date()));
  }

  function toggleTaskTime() {
    if (time !== null) {
      setTime(null);
      return;
    }
    if (!taskDate) return;
    setTime("12:30");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const problem = checkItemForm({ kind, taskDate, time, ends, allDay, keptTimes }, {
      date: dateRef.current?.validity.badInput === true,
      time: timeRef.current?.validity.badInput === true,
      starts: startsRef.current?.validity.badInput === true,
      ends: endsRef.current?.validity.badInput === true,
    });
    if (problem) {
      setError(problem);
      return;
    }
    const form = readItemForm(itemFormInput({
      kind, title, date, taskDate, time, starts, ends, allDay, important, roles, keptTimes, visibility,
    }));
    if (form.error) {
      setError(form.error);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(form.values);
      // Stays "saving" while the parent closes the dialog.
    } catch (failure) {
      setError(failure.message || `Couldn't save the ${kind}. Try again.`);
      setSaving(false);
    }
  }

  const form = (
    <>
      <DialogTopBar
        titleId={titleId}
        title={heading}
        start={<Button variant="text" onClick={onClose} disabled={saving}>Cancel</Button>}
        // Save and Done have their own keys: otherwise React reuses Done as this submit button, and Done saves too.
        end={<Button key="save" type="submit" variant="contained" disabled={saving || !title.trim()}>Save</Button>}
      />
      <DialogContent sx={{ px: 2.5, pt: 2, pb: 4 }}>
        <Stack sx={{ gap: 2.5 }}>
          {error && (
            <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main" }}>
              {error}
            </Typography>
          )}

          {/* A task can't become an event, so only when adding. */}
          {!item && (
            <ToggleButtonGroup
              exclusive
              fullWidth
              aria-label="Task or event"
              value={kind}
              onChange={(_, value) => {
                if (!value) return;
                setKind(value);
                if (value === "event" && !date) {
                  setDate(dateInput(new Date()));
                }
              }}
              disabled={saving}
            >
              <ToggleButton value="task">Task</ToggleButton>
              <ToggleButton value="event">Event</ToggleButton>
            </ToggleButtonGroup>
          )}

          <TextField
            label="Title"
            placeholder="What needs to happen?"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={saving}
            required
            fullWidth
            // Adding starts with typing the title. Editing, the keyboard would cover the form.
            autoFocus={!item}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <Stack component="section" aria-labelledby={whenId} sx={{ gap: 1.5 }}>
            <DialogSectionHeading id={whenId}>When</DialogSectionHeading>
            {keptTimes ? (
              <Stack sx={{ gap: 0.5 }}>
                <Typography variant="bodyLarge">{spanLabel(keptTimes)}</Typography>
                <Hint>These times run over more than one day, so they can't be changed here.</Hint>
              </Stack>
            ) : isTask ? (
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
            ) : (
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
            )}
          </Stack>

          {isTask && (
            <Card component="section" aria-labelledby={importantId} variant="outlined" sx={{ px: 2, py: 1 }}>
              <SwitchRow
                label={
                  <Stack id={importantId} component="span" direction="row" sx={{ gap: 1, alignItems: "center" }}>
                    <FlagOutlined aria-hidden="true" fontSize="small" />
                    Mark as important
                  </Stack>
                }
                checked={important}
                onChange={setImportant}
                disabled={saving}
              />
              <Hint sx={{ pb: 1 }}>
                Important tasks are always under Urgent on Today. Others move there by themselves when
                their deadline is less than {URGENT_WITHIN_HOURS} hours away.
              </Hint>
            </Card>
          )}

          <Stack sx={{ gap: 0.5 }}>
            <SwitchRow
              label="Private — only you can see the details"
              checked={visibility === "onlyMe"}
              onChange={(checked) => setVisibility(checked ? "onlyMe" : "everyone")}
              disabled={saving || !canChangePrivacy}
            />
            <Hint>
              {canChangePrivacy
                ? "Your family will see only a private task card or a busy timeslot."
                : "Only the creator can change privacy."}
            </Hint>
          </Stack>

          <ButtonBase
            ref={peopleRowRef}
            onClick={() => showPicker({ ...roles })}
            disabled={saving}
            sx={{
              gap: 1.5, minHeight: 64, py: 1, px: 1, mx: -1, justifyContent: "flex-start", textAlign: "left",
              borderTop: 1, borderBottom: 1, borderColor: "divider",
              "@media (hover: hover)": {
                "&:hover": { bgcolor: withOpacity(scheme("on-surface"), stateLayer.hover) },
              },
              "&.Mui-focusVisible": { outline: `3px solid ${scheme("secondary")}`, outlineOffset: -3 },
            }}
          >
            <PeopleOutlined aria-hidden="true" />
            <Stack sx={{ flex: 1, minWidth: 0, gap: 0.5 }}>
              <Typography variant="titleSmall" component="span">
                People
              </Typography>
              <People
                responsible={withRole(members, roles, "responsible")}
                attending={withRole(members, roles, "attending")}
              />
            </Stack>
            <ChevronRight aria-hidden="true" sx={{ color: "text.secondary" }} />
          </ButtonBase>

          {item && onDelete && (
            <Button
              color="error"
              startIcon={<DeleteOutlined />}
              onClick={onDelete}
              disabled={saving}
              sx={{ alignSelf: "flex-start" }}
            >
              Delete {kind}
            </Button>
          )}
        </Stack>
      </DialogContent>
    </>
  );

  const peopleView = picking && (
    <>
      <DialogTopBar
        titleId={titleId}
        titleRef={peopleTitleRef}
        title="Who is involved?"
        start={
          <Button variant="text" startIcon={<ChevronLeft />} onClick={() => showPicker(null)}>
            Back
          </Button>
        }
        end={
          <Button
            key="done"
            variant="contained"
            onClick={() => {
              setRoles(picking);
              showPicker(null);
            }}
          >
            Done
          </Button>
        }
      />
      <DialogContent sx={{ px: 2.5, pt: 2, pb: 4 }}>
        <PeoplePicker members={members} roles={picking} onChange={setPicking} you={memberId} />
      </DialogContent>
    </>
  );

  return (
    <Dialog
      open={open}
      // Escape on "Who is involved?" goes back to the item.
      onClose={saving ? undefined : picking ? () => showPicker(null) : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
      slotProps={{ paper: { component: "form", onSubmit: handleSubmit, noValidate: true }, transition: { onExited } }}
    >
      {picking ? peopleView : form}
    </Dialog>
  );
}
