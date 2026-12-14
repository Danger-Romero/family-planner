import { useEffect, useRef, useState } from "react";
import { newFamilyData } from "../utilities/familyDataChanges.js";
import { watchForChanges } from "../utilities/watchForChanges.js";

const failedCheck = "Couldn't check for changes. Trying again shortly.";

/**
 * Keeps a page's family data up to date with other members' changes, by calling `load()` every
 * 15 s while the page is visible and in use (see watchForChanges for when it pauses).
 *
 * - `data` is what the page shows now, and `onData(loaded)` shows a reload. A reload is only handed
 *   over when it differs from `data`, and not when the page changed `data` itself in the meantime
 *   (a tick or a save shown first wins; the next check catches up).
 * - `enabled` is false until the page's own first load has worked. While `busy` (a tick or a
 *   delete being saved) checks are skipped.
 *
 * Returns `paused` (show the Update button), `pollError` (the last check failed: show it until
 * one works) and `resume` (the Update button: check now and start again).
 */
export default function useFamilyPolling({ load, data, enabled, busy, onData }) {
  const [paused, setPaused] = useState(false);
  const [pollError, setPollError] = useState("");
  const watcher = useRef(null);
  // Checks read the page's latest values without restarting the timer on every render.
  const latest = useRef({ load, data, busy, onData });
  useEffect(() => {
    latest.current = { load, data, busy, onData };
  });

  useEffect(() => {
    if (!enabled) return undefined;

    async function poll() {
      const { load: loadNow, data: shown, busy: saving } = latest.current;
      if (saving) return;
      try {
        const loaded = await newFamilyData({
          load: loadNow,
          shown,
          isStillShown: () => latest.current.data === shown,
        });
        setPollError("");
        if (loaded) latest.current.onData(loaded);
      } catch {
        setPollError(failedCheck);
      }
    }

    watcher.current = watchForChanges({ poll, onPausedChange: setPaused });
    return () => {
      watcher.current.stop();
      watcher.current = null;
      setPaused(false);
      setPollError("");
    };
  }, [enabled]);

  function resume() {
    watcher.current?.resume();
  }

  return { paused, pollError, resume };
}
