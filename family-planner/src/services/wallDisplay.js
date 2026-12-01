const MINUTE = 60_000;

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
