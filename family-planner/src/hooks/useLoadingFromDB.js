import { useEffect, useEffectEvent, useState } from "react";

/**
 * Loads a page's data with `load()`, and loads it again when one of `keys` changes or `reload()` is
 * called (the Try again button). Every load shows the loading state again.
 *
 * - `load` is a function to call later, like `() => loadFamilyData(family)`. It's a new function on
 *   every render, so it isn't what decides when to load: `keys` are, such as `[family.id]`.
 *   Every value `load` reads that can change must be in `keys`: lint can't check this. The keys are
 *   compared as text (JSON), so use plain values such as ids.
 * - `initial` is what `dbObject` is before the first load has worked.
 * - `error` is "" when there is none. A failure shows its message, or `fallbackError` when it has none.
 * - `setDbObject` lets the page change what it shows after a save, a tick or a check for changes.
 *
 * An answer to an old load (the keys changed, or the page closed, while it ran) is dropped.
 */
export default function useLoadingFromDB(
  load,
  keys,
  { initial = null, fallbackError = "Could not load. Please try again." } = {},
) {
  const [dbObject, setDbObject] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  // Effect events see this render's `load` and `fallbackError` without being a reason to load again.
  const loadLatest = useEffectEvent(() => load());
  const messageFor = useEffectEvent((failure) => failure?.message || fallbackError);
  // One string for all the keys: it changes when any of them does.
  const keysText = JSON.stringify(keys);

  useEffect(() => {
    let ignore = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const loaded = await loadLatest();
        if (!ignore) setDbObject(loaded);
      } catch (failure) {
        if (!ignore) setError(messageFor(failure));
      }
      if (!ignore) setLoading(false);
    }

    run();
    return () => {
      ignore = true;
    };
  }, [keysText, reloadCount]);

  function reload() {
    setReloadCount((count) => count + 1);
  }

  return { dbObject, setDbObject, loading, error, reload };
}
