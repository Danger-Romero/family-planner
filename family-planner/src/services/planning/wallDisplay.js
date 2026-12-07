import { isUrgent } from "./myDay.js";

const MINUTE = 60_000;

/** Family-wide Urgent, Schedule and Anytime, independent of the personal My Day planner. */
export function planWallDisplay(items, now) {
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const nextDay = new Date(dayStart);
  nextDay.setDate(nextDay.getDate() + 1);
  const byTitle = (first, second) => first.title.localeCompare(second.title);

  function isOnDay(item) {
    if (item.kind === "task") {
      return Boolean(item.dueAt) && item.dueAt >= dayStart && item.dueAt < nextDay;
    }
    if (!item.startsAt) return false;
    return item.endsAt
      ? item.startsAt < nextDay && item.endsAt > dayStart
      : item.startsAt >= dayStart && item.startsAt < nextDay;
  }

  function timeInDay(item) {
    if (item.kind === "task") return item.dueAt.getTime();
    if (item.allDay || (item.endsAt && item.startsAt < dayStart && item.endsAt >= nextDay)) {
      return -Infinity;
    }
    return Math.max(item.startsAt.getTime(), dayStart.getTime());
  }

  const urgent = items
    .filter((item) => isUrgent(item, now))
    .sort((first, second) =>
      (first.dueAt ?? Infinity) - (second.dueAt ?? Infinity) || byTitle(first, second));
  const schedule = items
    .filter((item) => !isUrgent(item, now) && isOnDay(item))
    .sort((first, second) => timeInDay(first) - timeInDay(second) || byTitle(first, second));
  const anytime = items
    .filter((item) => item.kind === "task" && !item.completed && !item.dueAt && !isUrgent(item, now))
    .sort(byTitle);
  return { urgent, schedule, anytime };
}

/** Follow the local clock and refresh a mounted wall display. Returns its cleanup function. */
export function watchWallDisplay({ load, onTime, onData, onError }) {
  let active = true;
  let pending = false;
  let clockTimer;

  function updateTime() {
    if (!active) return;
    const now = new Date();
    onTime(now);
    clearTimeout(clockTimer);
    // Align each update to the next minute, including after the device wakes up.
    clockTimer = setTimeout(updateTime, MINUTE - (now.getTime() % MINUTE));
  }

  async function refresh() {
    if (!active || pending || document.visibilityState === "hidden") return;
    pending = true;
    try {
      const data = await load();
      if (active) onData(data);
    } catch (error) {
      if (active) onError(error);
    } finally {
      pending = false;
    }
  }

  function resume() {
    if (document.visibilityState === "hidden") return;
    updateTime();
    refresh();
  }

  updateTime();
  refresh();
  const refreshTimer = setInterval(refresh, MINUTE);
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("focus", resume);
  window.addEventListener("online", resume);

  return () => {
    active = false;
    clearTimeout(clockTimer);
    clearInterval(refreshTimer);
    document.removeEventListener("visibilitychange", resume);
    window.removeEventListener("focus", resume);
    window.removeEventListener("online", resume);
  };
}
