import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Section } from "../components/today/TodaySections";
import { loadFamilyData } from "../services/family/familyDataService";
import { byDue } from "../services/planning/today";

export default function AllTasksPage( { family }) {
  const [taskData, setTaskData] = useState({
    items: [],
    members: [],
    assignments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const loaded = await loadFamilyData(family);

        if (active) setTaskData(loaded);
      } catch (error) {
        if (active) {
          setError(error.message || "Could not load tasks");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [family]);

  const tasks = taskData.items
    .filter((item) => item.kind === "task")
    .sort(byDue);

  return (
    <>
      <Box sx={{ maxWidth: 600, mx: "auto", p: 2 }}>
        <Typography component="h1" variant="headlineMedium" sx={{ mb: 2 }}>
          All tasks
        </Typography>
        {loading ? (
          <Typography role="ststus">Loading tasks</Typography>
        ) : error ? (
          <Typography role="alert">{error}</Typography>
        ) : (
          <Section
            title="Family tasks"
            items={tasks}
            empty="No tasks right now."
            cards={{
              now: new Date(),
              members: taskData.members,
              assignments: taskData.assignments,
            }}
          />
        )}
      </Box>
    </>
  );
}
