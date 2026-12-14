import Parse from "../core/parse.js";
import { createBusyBlockACL } from "../family/familyAccess.js";

const BusyBlock = Parse.Object.extend("Busy_Block");
const Family = Parse.Object.extend("Family");
const Item = Parse.Object.extend("Item");
const Member = Parse.Object.extend("Member");

function toBusyBlock(row) {
  return {
    id: row.id,
    family: row.get("family")?.id,
    item: row.get("item")?.id,
    member: row.get("member")?.id,
    kind: row.get("kind"),
    dueAt: row.get("dueAt") ?? null,
    startsAt: row.get("startsAt") ?? null,
    endsAt: row.get("endsAt") ?? null,
    allDay: row.get("allDay") === true,
  };
}

export async function loadBusyBlocks(family) {
  const rows = await new Parse.Query(BusyBlock)
    .equalTo("family", Family.createWithoutData(family.id))
    .findAll();
  return rows.map(toBusyBlock);
}

function blocksForItem(itemId) {
  return new Parse.Query(BusyBlock)
    .equalTo("item", Item.createWithoutData(itemId))
    .findAll();
}

export async function deleteBusyBlocks(itemId) {
  const rows = await blocksForItem(itemId);
  if (rows.length) await Parse.Object.destroyAll(rows);
}

/** Copy only scheduling fields from a saved Parse Item, one block per involved member. */
export async function syncBusyBlocks(item, assignments, members) {
  const needsBlocks = item.get("visibility") === "onlyMe" &&
    !(item.get("kind") === "task" && item.get("completed"));
  if (!needsBlocks) {
    await deleteBusyBlocks(item.id);
    return;
  }

  const creatorId = item.get("createdBy")?.id;
  const memberIds = [...new Set(assignments.map((row) => row.member))];
  if (!memberIds.length) memberIds.push(creatorId);
  if (memberIds.some((id) => !members.some((member) => member.id === id))) {
    throw new Error("Choose busy block members from the item's family.");
  }
  const acl = createBusyBlockACL(members, creatorId);

  // The unique (item, member) index handles concurrent saves. A retry reuses saved rows.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const current = await blocksForItem(item.id);
    const blocks = memberIds.map((memberId) => {
      const block = current.find((row) => row.get("member")?.id === memberId) ?? new BusyBlock();
      const fields = {
        family: item.get("family"),
        item: Item.createWithoutData(item.id),
        member: Member.createWithoutData(memberId),
        kind: item.get("kind"),
        allDay: item.get("kind") === "event" && item.get("allDay") === true,
      };
      for (const [field, value] of Object.entries(fields)) {
        const previous = block.get(field);
        if (value instanceof Parse.Object ? previous?.id !== value.id : previous !== value) block.set(field, value);
      }
      for (const field of ["dueAt", "startsAt", "endsAt"]) {
        const date = item.get(field);
        if (date != null) {
          if (block.get(field)?.getTime() !== date.getTime()) block.set(field, date);
        } else if (block.has(field)) block.unset(field);
      }
      if (!block.getACL()?.equals(acl)) block.setACL(acl);
      return block;
    });
    try {
      const changed = blocks.filter((block) => block.dirty());
      if (changed.length) await Parse.Object.saveAll(changed);
    } catch (error) {
      if (attempt === 0 && error.code === Parse.Error.DUPLICATE_VALUE) continue;
      throw error;
    }
    const keptIds = new Set(blocks.map((row) => row.id));
    const removed = current.filter((row) => !keptIds.has(row.id));
    if (removed.length) await Parse.Object.destroyAll(removed);
    return;
  }
}

/** Full readable Items take precedence. Wall displays suppress all private details. */
export function mergeBusyBlocks(items, blocks, { hidePrivateDetails = false } = {}) {
  const readable = new Map(items.map((item) => [item.id, item]));
  const result = items.filter((item) => !hidePrivateDetails || item.visibility !== "onlyMe");
  const placeholders = new Map();
  for (const block of blocks) {
    const fullItem = readable.get(block.item);
    if (fullItem && (!hidePrivateDetails || fullItem.visibility !== "onlyMe" ||
      (fullItem.kind === "task" && fullItem.completed))) continue;
    if (!block.item || !block.member || !["task", "event"].includes(block.kind)) continue;
    if (block.kind === "event" && !block.startsAt) continue;
    if (!placeholders.has(block.item)) {
      placeholders.set(block.item, {
        id: block.item,
        family: block.family,
        kind: block.kind,
        title: block.kind === "task" ? "Private task" : "Busy",
        dueAt: block.dueAt ?? null,
        startsAt: block.startsAt ?? null,
        endsAt: block.endsAt ?? null,
        allDay: block.allDay === true,
        completed: false,
        manuallyUrgent: false,
        visibility: "onlyMe",
        isPrivatePlaceholder: true,
        memberIds: [],
      });
    }
    const placeholder = placeholders.get(block.item);
    if (!placeholder.memberIds.includes(block.member)) placeholder.memberIds.push(block.member);
  }
  return [...result, ...placeholders.values()];
}
