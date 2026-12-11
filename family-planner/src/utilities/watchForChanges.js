// How often an open page checks for other family members' changes, and how long it keeps checking
// without anyone using it. Each check costs at least 4 of the backend's 25,000 monthly requests.
export const POLL_INTERVAL = 15_000;
export const IDLE_AFTER = 5 * 60_000;

// Using the page: anything that shows someone is there. Scrolling by hand starts with one of these
// (wheel, touch, keys, or a press on the scrollbar). The scroll event itself isn't used: the browser
// also fires it when a reload moves content, which would keep a forgotten tab polling.
const activityEvents = ["pointerdown", "keydown", "wheel", "touchstart"];

/**
 * Call `poll` every `interval` while the page is visible and in use. Returns `{ resume, stop }`.
 *
 * - The first poll comes one interval after the start: the page has just loaded its data.
 * - A hidden tab doesn't poll, and a poll still running is never started again.
 * - After `idleAfter` without a tap, click, key or wheel, polling pauses and
 *   `onPausedChange(true)` is called. Using the page doesn't end the pause: `resume()` does (the
 *   Update button), and so does showing the tab again. Both poll at once, unless a poll started less
 *   than an interval ago, and call `onPausedChange(false)` if it was paused.
 * - A failed poll is ignored here; `poll` shows its own errors. `stop()` removes every timer and listener.
 */
export function watchForChanges({ poll, onPausedChange, interval = POLL_INTERVAL, idleAfter = IDLE_AFTER }) {
  let lastActivity = Date.now();
  let lastPoll = -Infinity;
  let running = false;
  let paused = false;
  let timer = null;

  function startPoll() {
    running = true;
    lastPoll = Date.now();
    // Calls poll now; a throw becomes a rejection like any other failure.
    new Promise((resolve) => resolve(poll()))
      .catch(() => {})
      .finally(() => {
        running = false;
      });
  }

  function tick() {
    if (document.visibilityState === "hidden" || running) return;
    if (Date.now() - lastActivity >= idleAfter) {
      clearInterval(timer);
      timer = null;
      paused = true;
      onPausedChange(true);
      return;
    }
    startPoll();
  }

  function noteActivity() {
    lastActivity = Date.now();
  }

  function restartTimer() {
    clearInterval(timer);
    timer = setInterval(tick, interval);
  }

  function resume() {
    lastActivity = Date.now();
    if (paused) {
      paused = false;
      onPausedChange(false);
      restartTimer();
    }
    if (!running && Date.now() - lastPoll >= interval) {
      startPoll();
      // The next poll is a whole interval after this one, not whenever the old timer was due.
      restartTimer();
    }
  }

  function handleVisibility() {
    if (document.visibilityState !== "hidden") resume();
  }

  restartTimer();
  document.addEventListener("visibilitychange", handleVisibility);
  for (const type of activityEvents) window.addEventListener(type, noteActivity, { capture: true, passive: true });

  function stop() {
    clearInterval(timer);
    timer = null;
    document.removeEventListener("visibilitychange", handleVisibility);
    for (const type of activityEvents) window.removeEventListener(type, noteActivity, { capture: true });
  }

  return { resume, stop };
}
