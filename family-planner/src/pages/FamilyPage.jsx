import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Link } from "react-router-dom";
import FamilyForm from "../components/family/FamilyForm.jsx";
import AddMemberForm from "../components/family/AddMemberForm.jsx";
import Member from "../components/family/Member.jsx";
import { loadMembers, addMember } from "../services/family/memberService.js";

// The same centred column as My Day and All Tasks. Its padding is the space above the heading.
function PageColumn({ children }) {
  return <Box sx={{ maxWidth: 600, mx: "auto", p: 2 }}>{children}</Box>;
}

// The M3 type scale, as on My Day: headline for the page, title for its sections. Typography has no
// margins, so these replace the browser's heading margins.
function PageHeading({ children }) {
  return <Typography variant="headlineMedium" component="h1" sx={{ mb: 1 }}>{children}</Typography>;
}

function SectionHeading({ children }) {
  return <Typography variant="titleLarge" component="h2" sx={{ mt: 3, mb: 1 }}>{children}</Typography>;
}

export default function FamilyPage({
  user,
  member,
  family,
  onCreate,
  onLogout,
  loggingOut,
}) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!family) return;
      setLoading(true);
      setError("");
      try {
        const loadedMembers = await loadMembers(family);
        if (active) setMembers(loadedMembers);
      } catch (error) {
        if (active) setError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [family, reload]);

  async function handleAdd(values) {
    const saved = await addMember(values);
    // Re-adding an account already in the family returns its existing member.
    const alreadyInFamily = members.some((each) => each.id === saved.id);
    setMembers((currentMembers) =>
      [...currentMembers.filter((each) => each.id !== saved.id), saved].sort(
        (first, second) => first.name.localeCompare(second.name),
      ),
    );
    return { member: saved, alreadyInFamily };
  }

  // Family is the settings page, so signing out lives here.
  const account = (
    <>
      <Typography variant="bodyMedium" sx={{ mt: 4, mb: 1 }}>
        Signed in as {user.username}.
      </Typography>
      <Button variant="outlined" onClick={onLogout} disabled={loggingOut}>
        {loggingOut ? "Logging out..." : "Log out"}
      </Button>
    </>
  );

  if (!family) {
    return (
      <PageColumn>
        <PageHeading>Your family</PageHeading>
        <Typography variant="bodyLarge" sx={{ mb: 1 }}>
          Create a family, or ask an adult family member to add your username:{" "}
          <strong>{user.username}</strong>.
        </Typography>
        <Typography variant="bodyLarge">
          If someone has just added you, refresh the page to load your family.
        </Typography>
        <FamilyForm onCreate={onCreate} />
        {account}
      </PageColumn>
    );
  }

  const isAdult = member.memberType === "adult";

  return (
    <PageColumn>
      <PageHeading>{family.name}</PageHeading>
      <Typography variant="bodyLarge" sx={{ mb: 2 }}>
        You are {member.name} ({member.memberType}).
      </Typography>
      <Button component={Link} to="/family/display" variant="outlined">
        Open wall display
      </Button>
      <SectionHeading>Members</SectionHeading>
      {loading ? (
        <Typography role="status" variant="bodyMedium">
          Loading members...
        </Typography>
      ) : error ? (
        <>
          <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main", mb: 1 }}>
            {error}
          </Typography>
          <Button
            type="button"
            variant="contained"
            size="small"
            onClick={() => setReload(reload + 1)}
          >
            Try again
          </Button>
        </>
      ) : (
        <ul>
          {members.map((each) => (
            <Member key={each.id} member={each} />
          ))}
        </ul>
      )}
      {isAdult && !loading && !error ? (
        <>
          <SectionHeading>Add a family member</SectionHeading>
          <AddMemberForm onAdd={handleAdd} />
        </>
      ) : !isAdult ? (
        <Typography variant="bodyMedium" sx={{ mt: 3 }}>
          Adult family members can add more members.
        </Typography>
      ) : null}
      {account}
    </PageColumn>
  );
}
