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

/** A viewport-sized wall display; Today and the calendar share one loaded dataset. */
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
    <Box
      sx={{
        // Fill the viewport even when the rest of the app has page margins.
        position: "fixed",
        inset: 0,
        height: "100dvh",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 3fr)",
        gridTemplateRows: "minmax(0, 1fr)",
        gap: 2,
        p: 2,
        boxSizing: "border-box",
        overflow: "hidden",
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}>
        <Button component={Link} to="/family" variant="text" sx={{ alignSelf: "flex-start", flexShrink: 0, mb: 2 }}>
          Back to Family
        </Button>
        <Box component="header" sx={{ flexShrink: 0, mb: 2, overflowWrap: "anywhere" }}>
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

        <Box
          component="section"
          aria-label="Today's information"
          tabIndex={0}
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            overflowY: "auto",
            overflowWrap: "anywhere",
            overscrollBehavior: "contain",
            "&:focus-visible": {
              outline: "2px solid",
              outlineColor: "primary.main",
              outlineOffset: -2,
            },
          }}
        >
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
            <TodaySections
              {...plan}
              now={data.now}
              members={data.members}
              assignments={data.assignments}
              readOnly
            />
          )}
        </Box>
      </Box>

      <Box
        component="section"
        aria-labelledby="wall-family-calendar-heading"
        sx={{ display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}
      >
        <Typography id="wall-family-calendar-heading" component="h2" variant="titleLarge" sx={{ flexShrink: 0, mb: 1 }}>
          Family calendar
        </Typography>
        {!loading && !error && data && (
          <Box sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            {memberCalendars.length === 0 ? (
              <Typography variant="bodyMedium">No family members to show.</Typography>
            ) : (
              <FamilyDayCalendar calendars={memberCalendars} selectedDate={data.now} height="100%" />
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}
