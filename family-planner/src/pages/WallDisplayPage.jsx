import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Link } from "react-router-dom";
import FamilyDayCalendar from "../components/calendar/FamilyDayCalendar.jsx";
import WallDisplaySections from "../components/wallDisplay/WallDisplaySections.jsx";
import { buildMemberCalendars } from "../services/planning/calendar.js";
import { loadFamilyData } from "../services/family/familyDataService.js";
import { clockTime, fullDate } from "../services/planning/myDay.js";
import { planWallDisplay, watchWallDisplay } from "../services/planning/wallDisplay.js";

/** A viewport-sized wall display; My Day and the calendar share one loaded dataset. */
export default function WallDisplayPage({ family }) {
  const [data, setData] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const loading = !data && !error;

  useEffect(() => watchWallDisplay({
    load: () => loadFamilyData(family, { hidePrivateDetails: true }),
    onTime: setNow,
    onData: (loaded) => {
      setData(loaded);
      setError("");
    },
    onError: (error) => setError(error.message || "Could not load the wall display. Please try again."),
  }), [family, reload]);

  function retry() {
    setError("");
    setReload((count) => count + 1);
  }

  const plan = data ? planWallDisplay(data.items, now) : null;
  const today = new Date(now).setHours(0, 0, 0, 0);
  // A new Date every clock tick would rerun the calendar's initial scroll effect.
  const selectedDate = useMemo(() => new Date(today), [today]);
  const memberCalendars = useMemo(
    () => data ? buildMemberCalendars(data, selectedDate) : [],
    [data, selectedDate],
  );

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
          <Typography
            component="time"
            dateTime={now.toISOString()}
            aria-label={`Current time: ${clockTime(now)}`}
            variant="displayLarge"
            sx={{ display: "block", my: 1, fontSize: "clamp(2rem, 6vw, 5rem)", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}
          >
            {clockTime(now)}
          </Typography>
          <Typography variant="bodyMedium" sx={{ color: "text.secondary" }}>
            {fullDate(now)}
          </Typography>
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
          {error && (
            <Box sx={{ mb: 2 }}>
              <Typography role="alert" variant="bodyMedium" sx={{ mb: 2 }}>
                {data && "Could not refresh. Showing the last loaded information. "}{error}
              </Typography>
              <Button variant="contained" onClick={retry}>
                Try again
              </Button>
            </Box>
          )}
          {loading ? (
            <Typography role="status" variant="bodyMedium">Loading the wall display…</Typography>
          ) : data && (
            <WallDisplaySections
              {...plan}
              now={now}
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
        {data && (
          <Box sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            {memberCalendars.length === 0 ? (
              <Typography variant="bodyMedium">No family members to show.</Typography>
            ) : (
              <FamilyDayCalendar calendars={memberCalendars} selectedDate={selectedDate} height="100%" />
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}
