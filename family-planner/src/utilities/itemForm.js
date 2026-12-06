/** The members with `role`, in family order. */
export function withRole(members, roles, role) {
  return members.filter((member) => roles[member.id] === role);
}

export const ROLE_AVATAR_VARIANT = { responsible: undefined, attending: "outlined", none: "dashed" };
