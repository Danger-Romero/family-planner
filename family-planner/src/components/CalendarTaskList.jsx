import Item from "./Item.jsx";

/** Displays the supplied tasks with their assignments, or an empty message. */
export default function CalendarTaskList({ tasks, members, assignments }) {
  return (
    <section>
      <h3>Tasks</h3>

      {tasks.length === 0 ? (
        <p>No tasks for this date.</p>
      ) : (
        <ul>
          {tasks.map((task) => (
            <Item
              key={task.id}
              item={task}
              members={members}
              assignments={assignments.filter(
                (assignment) => assignment.item === task.id,
              )}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
