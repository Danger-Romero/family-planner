import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Link } from "react-router-dom";
import FamilyDayCalendar from "../components/FamilyDayCalendar.jsx";
import TodaySections from "../components/today/TodaySections.jsx";
import { buildMemberCalendars } from "../services/calendar.js";
import { loadFamilyData } from "../services/familyDataService.js";
import { fullDate, planToday } from "../services/today.js";

/** Today and the family calendar share one loaded dataset. */
export default function WallDisplayPage({ family }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const loaded = await loadFamilyData(family);
        if (active) setData({ ...loaded, now: new Date() });
      } catch (error) {
        if (active) setError(error.message || "Could not load the wall display. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [family, reload]);

  const plan = data ? planToday(data.items, data.now) : null;
  const memberCalendars = data ? buildMemberCalendars(data, data.now) : [];

  return (
    <Box sx={{ p: 2 }}>
      <Button component={Link} to="/family" variant="text" sx={{ mb: 2 }}>
        Back to Family
      </Button>
      <Box component="header" sx={{ mb: 2 }}>
        <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
          {family.name}
        </Typography>
        <Typography component="h1" variant="headlineMedium">Wall display</Typography>
        {!loading && !error && data && (
          <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
            {fullDate(data.now)}
          </Typography>
        )}
      </Box>

      {loading ? (
        <Typography role="status" variant="bodyMedium">Loading the wall display…</Typography>
      ) : error ? (
        <>
          <Typography role="alert" variant="bodyMedium" sx={{ mb: 2 }}>{error}</Typography>
          <Button variant="contained" onClick={() => setReload((count) => count + 1)}>
            Try again
          </Button>
        </>
      ) : data && (
        <>
          <TodaySections
            {...plan}
            now={data.now}
            members={data.members}
            assignments={data.assignments}
            readOnly
          />
          <Box component="section" aria-labelledby="wall-family-calendar-heading">
            <Typography id="wall-family-calendar-heading" component="h2" variant="titleLarge" sx={{ mb: 1 }}>
              Family calendar
            </Typography>
            {memberCalendars.length === 0 ? (
              <Typography variant="bodyMedium">No family members to show.</Typography>
            ) : (
              <FamilyDayCalendar calendars={memberCalendars} selectedDate={data.now} />
            )}
          </Box>
        </>
      )}
    </Box>
  );
}
