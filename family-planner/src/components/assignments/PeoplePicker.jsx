import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useId } from "react";
import { scheme } from "../../theme/m3";
import MemberAvatar from "../family/MemberAvatar.jsx";
import DialogSectionHeading from "../shared/DialogSectionHeading.jsx";
import { ROLE_AVATAR_VARIANT, withRole } from "../../utilities/itemForm.js";
import RoleSummary from "./RoleSummary.jsx";

/**
 * "Who is involved?": each family member is not involved, responsible or attending (one role
 * each). `roles` is as from rolesOf; `you` is the id of who is signed in.
 */
export default function PeoplePicker({ members, roles, onChange, you }) {
  const familyId = useId();
  const roleOf = (member) => roles[member.id] ?? "none";
  const setRole = (member, role) => {
    const next = { ...roles };
    if (role === "none") delete next[member.id];
    else next[member.id] = role;
    onChange(next);
  };
  const responsible = withRole(members, roles, "responsible");

  return (
    <Stack sx={{ gap: 2 }}>
      <Stack direction="row" sx={{ gap: 1 }}>
        <RoleSummary
          title="Responsible"
          description="Makes sure it happens"
          role="responsible"
          members={responsible}
          empty="No one yet"
          emptyColor="error.main"
        />
        <RoleSummary
          title="Attending"
          description="Takes part or needs to be there"
          role="attending"
          members={withRole(members, roles, "attending")}
          empty="No one"
          emptyColor="text.secondary"
        />
      </Stack>

      {responsible.length === 0 && (
        <Stack
          direction="row"
          sx={{
            gap: 1, alignItems: "center", p: 1.5, borderRadius: 3,
            bgcolor: scheme("error-container"), color: scheme("on-error-container"),
          }}
        >
          <WarningAmberRounded aria-hidden="true" />
          <Typography variant="bodyMedium">
            Pick at least one person who is responsible, so someone makes sure it happens.
          </Typography>
        </Stack>
      )}

      <Box component="section" aria-labelledby={familyId}>
        <DialogSectionHeading id={familyId}>Family</DialogSectionHeading>
        {/* role="list": Safari drops the list semantics of a list without bullets. */}
        <Stack component="ul" role="list" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {members.map((member) => (
            <Stack
              component="li"
              key={member.id}
              sx={{ gap: 1.25, py: 1.5, borderBottom: 1, borderColor: "divider" }}
            >
              <Stack direction="row" sx={{ gap: 1.5, alignItems: "center" }}>
                {/* Hidden from screen readers: the name is next to it, and the role below. */}
                <MemberAvatar
                  member={member}
                  variant={ROLE_AVATAR_VARIANT[roleOf(member)]}
                  aria-hidden="true"
                  sx={{ width: 40, height: 40, typography: "titleMedium", "& .MuiSvgIcon-root": { fontSize: 24 } }}
                />
                <Stack sx={{ minWidth: 0 }}>
                  <Typography variant="titleMedium" component="span">
                    {member.name}
                  </Typography>
                  <Typography variant="bodyMedium" component="span" sx={{ color: "text.secondary" }}>
                    {member.memberType === "child" ? "Child" : "Adult"}
                    {member.id === you && " · you"}
                  </Typography>
                </Stack>
              </Stack>
              <ToggleButtonGroup
                exclusive
                fullWidth
                aria-label={`${member.name}'s role`}
                value={roleOf(member)}
                // Tapping the role that's on keeps it (MUI would turn it off).
                onChange={(_, role) => role && setRole(member, role)}
                // 12px instead of 16px at the sides, so the three labels fit on a 320px-wide phone.
                sx={{ "& .MuiToggleButton-root": { px: 1.5 } }}
              >
                <ToggleButton value="none">Not involved</ToggleButton>
                <ToggleButton value="responsible">Responsible</ToggleButton>
                <ToggleButton value="attending">Attending</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          ))}
        </Stack>
      </Box>
    </Stack>
  );
}
