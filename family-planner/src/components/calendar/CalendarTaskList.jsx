import TaskCard from "../items/TaskCard.jsx";
import Typography from "@mui/material/Typography";
import { peopleOf } from "../../services/planning/today.js";

/** Displays the supplied tasks with their assignments, or an empty message. */
export default function CalendarTaskList({
  tasks,
  members,
  assignments,
  selectedDate,
  savingIds = [],
  onToggle,
  onEdit,
}) {
  return (
    <section>
      <Typography component="h3" variant="titleMedium" sx={{ mt: 2, mb: 1 }}>
        Tasks
      </Typography>

      {tasks.length === 0 ? (
        <p>No tasks for this date.</p>
      ) : (
        <ul role="list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              people={peopleOf(task.id, assignments, members)}
              now={selectedDate}
              saving={savingIds.includes(task.id)}
              onToggle={onToggle}
              onEdit={onEdit}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
