import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import CalendarDateSelector from "../components/calendar/CalendarDateSelector.jsx";
import CalendarTaskList from "../components/calendar/CalendarTaskList.jsx";
import FamilyDayCalendar from "../components/calendar/FamilyDayCalendar.jsx";
import { buildMemberCalendars, isOnDate } from "../services/planning/calendar.js";
import { loadFamilyData } from "../services/family/familyDataService.js";

export default function CalendarPage({ family }) {
  const [days] = useState(() =>
    Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + index);
      return date;
    }),
  );

  const [selectedDate, setSelectedDate] = useState(() => days[0]);
  const [calendarData, setCalendarData] = useState({
    items: [],
    members: [],
    assignments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const loadedCalendarData = await loadFamilyData(family);

        if (active) setCalendarData(loadedCalendarData);
      } catch (error) {
        if (active) {
          setError(error.message || "Could not load the calendar.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [family, reload]);

  const visibleTasks = calendarData.items
    .filter((item) => item.kind === "task" && isOnDate(item, selectedDate))
    .sort((first, second) => first.dueAt - second.dueAt);

  const memberCalendars = buildMemberCalendars(calendarData, selectedDate);

  return (
    <>
      <h1>Calendar</h1>

      <CalendarDateSelector
        days={days}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
      />

      <h2>
        {selectedDate.toLocaleDateString(undefined, {
          dateStyle: "full",
        })}
      </h2>

      {loading ? (
        <p role="status">Loading the calendar...</p>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <Button
            type="button"
            variant="outlined"
            onClick={() => setReload((current) => current + 1)}
          >
            Try again
          </Button>
        </>
      ) : (
        <>
          <section>
            <h3>Events</h3>

            {memberCalendars.length === 0 ? (
              <p>No family members to show.</p>
            ) : (
              <FamilyDayCalendar
                key={selectedDate.getTime()}
                calendars={memberCalendars}
                selectedDate={selectedDate}
              />
            )}
          </section>

          <CalendarTaskList
            tasks={visibleTasks}
            members={calendarData.members}
            assignments={calendarData.assignments}
            selectedDate={selectedDate}
          />
        </>
      )}
    </>
  );
}
