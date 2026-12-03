import { useId } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { busyMembersOf, peopleOf } from "../../services/planning/today.js";
import EventCard from "../items/EventCard.jsx";
import TaskCard from "../items/TaskCard.jsx";

/**
 * One item as a TaskCard or an EventCard. `urgent`: the card says why it's urgent. `day`: the day
 * an event is listed under, for its times. `onEdit(item)`: tapping the card opens it. With
 * `readOnly`, a task only shows whether it's done, and the card can't be ticked or opened.
 */
function ItemCard({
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

/**
 * The family's Urgent, Schedule and Anytime lists (see planWallDisplay), as the wall display shows
 * them. readOnly shows task status without completion or editing controls.
 */
export default function TodaySections({
  now, urgent, schedule, anytime = [], members, assignments, savingIds = [],
  readOnly = false, onToggle, onEdit,
}) {
  const cards = { now, members, assignments, savingIds, readOnly, onToggle, onEdit };
  return (
    <>
      <Section title="Urgent" items={urgent} cards={{ ...cards, urgent: true }} />
      <Section title="Schedule" items={schedule} cards={cards} empty="Nothing planned for today." />
      <Section title="Anytime" items={anytime} cards={cards} />
    </>
  );
}
