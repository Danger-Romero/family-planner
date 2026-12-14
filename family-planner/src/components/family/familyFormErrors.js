/**
 * What each field of the create-family form is missing, or "" when it's filled in. A name of only
 * spaces counts as empty. In its own file so FamilyForm.jsx only exports a component (fast refresh).
 */
export function familyFormErrors(name, memberName) {
  return {
    name: name.trim() ? "" : "Enter a name for your family.",
    memberName: memberName.trim() ? "" : "Enter the name the family will see.",
  };
}
