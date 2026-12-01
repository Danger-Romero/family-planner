import { useId } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { peopleOf } from "../../services/today.js";
import EventCard from "./EventCard.jsx";
import TaskCard from "./TaskCard.jsx";

/** A titled list of cards. Without items it shows `empty`, or nothing at all. */
function Section({ title, items, renderItem, empty }) {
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
          {items.map(renderItem)}
        </Stack>
      )}
    </Box>
  );
}

/** Shared Today lists; readOnly shows task status without completion or editing controls. */
export default function TodaySections({
  now, urgent, schedule, anytime = [], members, assignments, savingIds = [],
  readOnly = false, onToggle, onEdit,
}) {
  const card = (urgentSection) => (item) => {
    const people = peopleOf(item.id, assignments, members);
    return item.kind === "task" ? (
      <TaskCard
        key={item.id}
        task={item}
        people={people}
        now={now}
        urgent={urgentSection}
        saving={savingIds.includes(item.id)}
        readOnly={readOnly}
        onToggle={onToggle}
        onEdit={onEdit}
      />
    ) : (
      // Support both EventCard date props while the Today branch is being integrated.
      <EventCard key={item.id} event={item} people={people} now={now} day={now} />
    );
  };

  return (
    <>
      <Section title="Urgent" items={urgent} renderItem={card(true)} />
      <Section title="Schedule" items={schedule} renderItem={card(false)} empty="Nothing planned for today." />
      <Section title="Anytime" items={anytime} renderItem={card(false)} />
    </>
  );
}
