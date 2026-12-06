import Stack from "@mui/material/Stack";
import MemberAvatar from "../family/MemberAvatar.jsx";

/**
 * Who is busy with a private item: plain avatars, without role labels, as busy blocks don't
 * record roles. `members` come from busyMembersOf (services/planning/today.js). Nothing without any.
 */
export default function BusyPeople({ members }) {
  if (members.length === 0) return null;
  return (
    <Stack direction="row" sx={{ alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
      {/* "Anna, busy": a private task card doesn't say "Busy" anywhere else. */}
      {members.map((member) => <MemberAvatar key={member.id} member={member} label={`${member.name}, busy`} />)}
    </Stack>
  );
}
