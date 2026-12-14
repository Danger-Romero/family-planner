import Parse from "../core/parse.js";

// Family and Member records can be changed by adults. Shared Items can be
// changed by every linked account. Members without accounts need no ACL entry.
export function createFamilyACL(members, allMembersCanWrite = false) {
  const acl = new Parse.ACL();
  for (const member of members) {
    if (!member.user) continue;
    acl.setReadAccess(member.user, true);
    if (allMembersCanWrite || member.memberType === "adult") {
      acl.setWriteAccess(member.user, true);
    }
  }
  return acl;
}

function creatorAccount(members, creatorId) {
  const userId = members.find((member) => member.id === creatorId)?.user;
  if (!userId) throw new Error("The item's creator needs a linked account for private items.");
  return userId;
}

/** Item and Assignment permissions use the original creator's account. */
export function createItemACL(members, creatorId, visibility = "everyone") {
  if (visibility === "everyone") return createFamilyACL(members, true);
  if (visibility !== "onlyMe") throw new Error("Choose everyone or onlyMe for visibility.");

  const userId = creatorAccount(members, creatorId);
  const acl = new Parse.ACL();
  acl.setReadAccess(userId, true);
  acl.setWriteAccess(userId, true);
  return acl;
}

/** Adults can extend block sharing; a child creator must also retain write access. */
export function createBusyBlockACL(members, creatorId) {
  const acl = createFamilyACL(members);
  acl.setWriteAccess(creatorAccount(members, creatorId), true);
  return acl;
}
