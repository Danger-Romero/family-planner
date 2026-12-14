import { useRef, useState } from "react";
import { dateInput, fitsItemForm, readItemForm, rolesOf } from "../services/planning/myDay.js";
import {
  canAddEndTime, checkItemForm, endTimeAfter, initialItemFields, itemFormInput,
} from "../utilities/itemForm.js";

/**
 * The item dialog's form: its fields, the buttons that add and remove the optional ones, and saving.
 * The fields start from `item` (null when adding, then from `newItemValues`; see initialItemFields)
 * and `assignments` when the dialog is mounted.
 * `handleSubmit` checks the fields, then calls `onSave(values)` with the values from readItemForm
 * and waits for it; if it throws, `error` says why. A task's fields are in `task`, an event's in
 * `event`, and both share one `dateRef`.
 */
export default function useItemForm({ item, assignments, memberId, onSave, newItemValues }) {
  const [initial] = useState(() => initialItemFields(item, newItemValues));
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

  function changeKind(value) {
    if (!value) return;
    setKind(value);
    if (value === "event" && !date) {
      setDate(dateInput(new Date()));
    }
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
    const result = readItemForm(itemFormInput({
      kind, title, date, taskDate, time, starts, ends, allDay, important, roles, keptTimes, visibility,
    }));
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(result.values);
      // Stays "saving" while the parent closes the dialog.
    } catch (failure) {
      setError(failure.message || `Couldn't save the ${kind}. Try again.`);
      setSaving(false);
    }
  }

  return {
    kind, changeKind, title, setTitle, heading, isTask, keptTimes,
    important, setImportant, visibility, setVisibility, canChangePrivacy,
    roles, setRoles, saving, error, handleSubmit,
    task: { taskDate, setTaskDate, time, setTime, toggleTaskDate, toggleTaskTime, dateRef, timeRef },
    event: {
      date, setDate, starts, setStarts, ends, setEnds, allDay, setAllDay, canAddEnd, toggleEndTime,
      dateRef, startsRef, endsRef,
    },
  };
}
