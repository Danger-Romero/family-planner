import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import Avatar from "@mui/material/Avatar";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MemberAvatar from "../family/MemberAvatar.jsx";

const memberFilterButtonSx = (selected) => ({
  flexDirection: "column", gap: 0.75, p: 1, borderRadius: 2,
  minWidth: 64, maxWidth: 112, flexShrink: 0,
  color: selected ? "primary.main" : "text.secondary",
  bgcolor: selected ? "action.selected" : "transparent",
  "&:hover": { bgcolor: "action.hover" },
  "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
});

/** Member buttons for filtering tasks; the page keeps the selection state. */
export default function MemberTaskFilter({ members, selectedMemberIds, onSelectAll, onSelectMember }) {
  return (
    <Stack
      direction="row"
      role="group"
      aria-label="Filter tasks by family member"
      sx={{ alignItems: "center", gap: 1, overflowX: "auto", p: 0.5, mb: 2 }}
    >
      <ButtonBase
        aria-pressed={selectedMemberIds === null}
        onClick={onSelectAll}
        sx={memberFilterButtonSx(selectedMemberIds === null)}
      >
        <Avatar
          variant={selectedMemberIds === null ? "circular" : "outlined"}
          aria-hidden="true"
          sx={{ width: 40, height: 40 }}
        >
          <GroupsOutlined />
        </Avatar>
        <Typography component="span" variant="labelMedium" noWrap sx={{ maxWidth: "100%" }}>
          All
        </Typography>
      </ButtonBase>
      {members.map((familyMember) => {
        const selected = selectedMemberIds === null || selectedMemberIds.includes(familyMember.id);
        return (
          <ButtonBase
            key={familyMember.id}
            aria-pressed={selected}
            onClick={() => onSelectMember(familyMember.id)}
            sx={memberFilterButtonSx(selected)}
          >
            <MemberAvatar
              member={familyMember}
              variant={selected ? "circular" : "outlined"}
              aria-hidden="true"
              sx={{ width: 40, height: 40 }}
            />
            <Typography component="span" variant="labelMedium" noWrap sx={{ maxWidth: "100%" }}>
              {familyMember.name}
            </Typography>
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
