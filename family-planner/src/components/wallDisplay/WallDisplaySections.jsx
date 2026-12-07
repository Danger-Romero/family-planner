import { Section } from "../items/Section.jsx";

/**
 * The family's Urgent, Schedule and Anytime lists (see planWallDisplay), as the wall display shows
 * them. readOnly shows task status without completion or editing controls.
 */
export default function WallDisplaySections({
  now, urgent, schedule, anytime = [], members, assignments, savingIds = [],
  readOnly = false, onToggle, onEdit,
}) {
  const cards = { now, members, assignments, savingIds, readOnly, onToggle, onEdit };
  return (
    <>
      <Section title="Urgent" items={urgent} cards={{ ...cards, urgent: true }} />
      <Section title="Schedule" items={schedule} cards={cards} empty="Nothing planned for today." />
      <Section title="Anytime" items={anytime} cards={cards} />
    </>
  );
}
