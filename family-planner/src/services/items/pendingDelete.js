// Delete with Undo on the My Day page: a deleted item stays on screen for UNDO_SECONDS, and only
// then is it really deleted. Plain functions and a timer, with no React or Parse, so they can be
// tested on their own (tests/pendingDelete.test.js).

/** How long the Undo button stays up before an item is really deleted. */
export const UNDO_SECONDS = 8;

/**
 * A controller for one pending delete at a time. `commit(item)` really deletes an item and must
 * handle its own errors; `onChange(item)` is told the pending item, or null when there's none.
 * Returns { start(item), undo(), flush() }:
 * - `start` finishes any pending item first, then makes `item` pending until `delay` runs out;
 * - `undo` cancels the pending item, so it's never committed;
 * - `flush` commits the pending item now, and resolves at once when nothing is pending.
 * The functions don't use `this`, so they can be passed around as props.
 */
export function createPendingDelete({ commit, onChange, delay = UNDO_SECONDS * 1000 }) {
  let pending = null;
  let timer = null;

  function flush() {
    clearTimeout(timer);
    if (!pending) return Promise.resolve();
    const item = pending;
    pending = null;
    onChange(null);
    return commit(item);
  }

  function start(item) {
    flush();
    pending = item;
    onChange(item);
    timer = setTimeout(flush, delay);
  }

  function undo() {
    if (!pending) return;
    clearTimeout(timer);
    pending = null;
    onChange(null);
  }

  return { start, undo, flush };
}
