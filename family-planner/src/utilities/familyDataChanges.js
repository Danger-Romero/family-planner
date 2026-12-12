// What a family dataset holds that other members can change. Anything else beside it (My Day's
// layout, for example) is worked out from these.
const parts = ["items", "members", "assignments"];

/** One part as a set: its entries as JSON, sorted, so order doesn't count and dates compare by value. */
function asSet(list = []) {
  return list.map((entry) => JSON.stringify(entry)).sort().join("\n");
}

/** Whether two family datasets have the same items, members and assignments. */
export function sameFamilyData(first, second) {
  return parts.every((part) => asSet(first[part]) === asSet(second[part]));
}

/**
 * Reloads the family data for a poll. Resolves to the new data when it should be shown, or `null`
 * when nothing changed, or when the page changed its own data during the load (a tick or a save
 * being shown first): that change wins, and the next poll picks up anything else. A failed load rejects.
 */
export async function newFamilyData({ load, shown, isStillShown }) {
  const loaded = await load();
  if (!isStillShown() || sameFamilyData(loaded, shown)) return null;
  return loaded;
}
