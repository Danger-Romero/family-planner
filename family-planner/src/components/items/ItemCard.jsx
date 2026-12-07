import { busyMembersOf, peopleOf } from "../../services/planning/today.js";
import EventCard from "./EventCard.jsx";
import TaskCard from "./TaskCard.jsx";

/**
 * One item as a TaskCard or an EventCard. `urgent`: the card says why it's urgent. `day`: the day
 * an event is listed under, for its times. `onEdit(item)`: tapping the card opens it. With
 * `readOnly`, a task only shows whether it's done, and the card can't be ticked or opened.
 */
export default function ItemCard({
  item, now, members, assignments, savingIds = [], readOnly = false, onToggle, onEdit, urgent = false, day = now,
}) {
  const people = peopleOf(item.id, assignments, members);
  const busyMembers = busyMembersOf(item, members);
  return item.kind === "task" ? (
    <TaskCard
      task={item}
      people={people}
      busyMembers={busyMembers}
      now={now}
      urgent={urgent}
      saving={savingIds.includes(item.id)}
      readOnly={readOnly}
      onToggle={onToggle}
      onEdit={onEdit}
    />
  ) : (
    <EventCard event={item} people={people} busyMembers={busyMembers} day={day} onEdit={readOnly ? undefined : onEdit} />
  );
}
