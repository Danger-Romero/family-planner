import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MemberAvatar from "../family/MemberAvatar.jsx";
import Hint from "../shared/Hint.jsx";
import { ROLE_AVATAR_VARIANT } from "../../utilities/itemForm.js";

/** One role's box at the top of "Who is involved?": who has it, or `empty`. */
export default function RoleSummary({ title, description, members, role, empty, emptyColor }) {
  return (
    <Card variant="outlined" sx={{ flex: "1 1 0", minWidth: 0, p: 1.5, display: "flex", flexDirection: "column", gap: 0.5 }}>
      <Typography variant="titleSmall" component="p">
        {title}
      </Typography>
      <Hint>{description}</Hint>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5, minHeight: 28, alignItems: "center", mt: 0.5 }}>
        {members.length > 0 ? (
          members.map((member) => <MemberAvatar key={member.id} member={member} variant={ROLE_AVATAR_VARIANT[role]} />)
        ) : (
          <Typography variant="labelLarge" sx={{ color: emptyColor }}>
            {empty}
          </Typography>
        )}
      </Stack>
    </Card>
  );
}
