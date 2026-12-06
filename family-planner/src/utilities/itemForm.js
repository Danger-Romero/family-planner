/** The members with `role`, in family order. */
const withRole = (members, roles, role) => members.filter((member) => roles[member.id] === role);

const avatarVariant = { responsible: undefined, attending: "outlined", none: "dashed" };
