# Family planner

A React and JavaScript app built with Vite, using Parse/Back4App for accounts
and shared data. Adults can manage family members, and linked accounts can
add, edit and delete tasks and events, assign responsible and attending
members, complete tasks, and see the family's day, with its tasks and events,
on the My Day page. Creators can make their tasks and events private: other
family members see a generic task card or busy timeslot, with who's busy,
while the details remain accessible only to the creator's account.

The group uses **one shared Back4App app**. Each member runs the frontend
locally and connects to that same backend. The [database setup](#shared-database-setup-once-per-group)
only needs to be completed once for the group.

## Local setup (each group member)

You need Node.js **22.12 or newer**, npm, and a copy of this repository.
Ask the group for the shared Back4App Application ID, JavaScript key, and
server URL before starting.

1. Open a terminal at the repository root, enter this project, and install the
   dependencies from the lockfile:

   ```sh
   cd family-planner
   npm ci
   ```

2. Copy the environment template:

   ```sh
   cp .env.example .env.local
   ```

   In Windows PowerShell, use `Copy-Item .env.example .env.local`.

3. Open `.env.local` and replace the placeholders with the shared app's values:

   ```dotenv
   VITE_PARSE_SERVER_URL=https://parseapi.back4app.com
   VITE_PARSE_APP_ID=your-application-id-here
   VITE_PARSE_JS_KEY=your-javascript-key-here
   ```

   These are available in Back4App under **App Settings → Security & Keys**.
   Use the server URL for the shared app. `.env.local` is ignored by Git;
   keep it local. Use the **JavaScript key**, never the master key. Values
   prefixed with `VITE_` are included in the frontend.

4. Once the shared database is configured, start the app:

   ```sh
   npm run dev
   ```

   Open the local URL printed in the terminal. Stop the server with `Ctrl+C`.
   Restart it whenever you change `.env.local`.

## Try the app together

1. The first person signs up, creates a family, and enters their own name.
   They become the family's first adult member.
2. Other group members sign up with their own usernames. If you are joining
   the shared family, leave the create-family form blank and wait to be added.
3. The first adult opens **Family** and adds each person using their name,
   member type, and exact signup username. Choose **adult** for group members
   who need to manage members. Add accounts one at a time.
4. Each added person refreshes the page to load the shared family.
5. On **My Day**, tap **+** to add a task or an event. A task has a title, an
   optional date and deadline (without a time, it's due at the end of the day)
   and **Mark as important**. An event has a title, a date, and a start and end
   time, or **All day**. Under **People**, choose for each member whether they
   are **Not involved**, **Responsible** or **Attending**. Tap a task or an event to
   change it, and tick a task's box to mark it done. To delete one, open it
   and tap **Delete task** or **Delete event**; you can **Undo** for 8
   seconds.
6. **My Day** is your own overview: the family's urgent tasks, your tasks
   (where you're responsible or attending, whatever the date), tasks nobody
   is assigned to yet, and the family's events today and tomorrow, with the
   names assigned to each role. Adults also see, under their tasks, the tasks
   of family members without a login. Log out from **Family** to switch
   accounts.

To add a person without a login, leave the username blank on the Family form.
This creates a member record without creating an account. Linking a login to
an existing member without an account is not implemented yet.

Each account can belong to one family. Changes from other people appear when
you refresh or revisit a page; the app has no live subscriptions. Date/time
inputs use your browser's local time.

### Responsible and attending

An item can have several responsible members and several attending members.
Members without accounts can be assigned, and assignments are optional;
existing items start unassigned.

The app gives each member one role per item. The database and services still
allow a member to have both roles; the dialog shows such a member as
responsible, and saving the item from the dialog removes their attending
record.

Each member/role pair is a separate `Assignment` record pointing to an `Item`
and a `Member`. The [ER diagram](docs/er-diagram.mmd) shows these relationships.
`Item.createdBy` still identifies the creator. Assignment roles describe who is
responsible or attending; they do not change account permissions.

### Private tasks and events

In the My Day editing dialog, turn on **Private — only you can see the details**.
Only the original creator can change an item's privacy through the app.

- The creator sees the full item and can edit, complete, or delete it.
- Other linked family accounts see **Private task** or **Busy**, with the
  relevant date or time. Placeholders cannot be opened, edited, or completed.
  They do not show the title, note, assignment roles, or importance.
- On My Day, task placeholders appear under **Private tasks**. Event
  placeholders appear in the schedule and calendar, including the relevant
  members' calendar columns.
- Being responsible or attending does not reveal a private item's details,
  even for an adult account. Privacy belongs to the original creator's account.
- The wall display shows placeholders even for the signed-in creator's private
  items. This hides details on the shared screen; that account still has
  permission to fetch its own private records.

### How privacy works

The implementation extends the existing `Busy_Block` entity and uses ordinary
Parse requests and ACLs; it needs no Cloud Code.

1. The full `Item` stays in its existing class. `visibility` is `everyone` or
   `onlyMe`; a missing value on an older item means `everyone`. For `onlyMe`,
   both the Item and its Assignments receive an ACL with read/write access for
   the original creator's account only. The account is found through
   `Item.createdBy` → `Member.user`.
2. `busyBlockService.js` copies only the scheduling fields into `Busy_Block`:
   `family`, `item`, `member`, `kind`, `dueAt`, `startsAt`, `endsAt`, and `allDay`.
   There is one block per distinct involved member, regardless of role. An
   unassigned item uses its creator as the block's member. Identifiers, involved
   members, item kind, and scheduling information are intentionally shared.
3. `loadFamilyData` loads accessible Items and Busy Blocks separately. A full
   readable Item takes precedence over its blocks; otherwise, the blocks are
   grouped into one placeholder. Hidden Items' Assignments are not requested.
   The wall display replaces all private Items with placeholders.
4. The services keep blocks in step with saves: rescheduling updates dates,
   changing people adds/removes member blocks, completing a private task removes
   its blocks, and reopening it recreates them. Making an item shared removes
   its blocks. Deletion removes Assignments and blocks before the Item, after
   the Undo period.

This keeps tasks and events in one existing model, reuses their forms, and adds
four fields to the original Busy Block design: `family` for family queries,
`kind` to choose a task card or event slot, `dueAt` for tasks, and `allDay` for
all-day events. Copying these few scheduling fields lets other accounts render
a placeholder without permission to read the full Item. Back4App enforces the
record ACLs; simply hiding text in React would leave the details readable.

### If saving fails

A task or event is saved before its assignments and the final Busy Block
updates. If saving people or shared availability fails, the dialog says so
and stays open with your selections. The saved item can already appear on
My Day, while placeholders may be missing or out of date. Tap **Save** again
to finish: it updates that item rather than adding another one.

Saving assignments saves new pairs before deleting deselected pairs and keeps
unchanged records. Each retry reads the stored pairs again, so successful parts
are reused. A duplicate-value error triggers one automatic retry. Other
failures are shown for a manual retry. These saves are several requests, not
one transaction. Busy Block synchronization follows the same approach: it
reuses existing item/member rows, saves changes before deleting obsolete rows,
and retries a duplicate-value conflict once.

## Shared database setup (once per group)

### 1. Classes and fields

Create `Family`, `Member`, `Item`, `Assignment`, and `Busy_Block` in Protected
mode, then apply the permissions below. If a class already exists, check its
fields and settings. Names are case-sensitive. Parse automatically adds
`objectId`, `createdAt`, `updatedAt`, and `ACL`.

| Class | Field | Type / purpose |
| --- | --- | --- |
| Family | `name` | String |
| Member | `family` | Pointer → Family |
| Member | `user` | Pointer → _User; optional, omit when there is no account |
| Member | `name` | String |
| Member | `memberType` | String: `adult` or `child` |
| Member | `birthDate` | Date; optional |
| Member | `avatarIcon` | String; optional, an icon name such as `pets`; omit for the initial |
| Item | `family` | Pointer → Family |
| Item | `createdBy` | Pointer → Member |
| Item | `kind` | String: `task` or `event` |
| Item | `title` | String |
| Item | `note` | String; initially empty |
| Item | `dueAt` | Date; optional, tasks only |
| Item | `startsAt` | Date; required for events |
| Item | `endsAt` | Date; optional, after `startsAt` |
| Item | `allDay` | Boolean; initially `false` |
| Item | `manuallyUrgent` | Boolean; initially `false` |
| Item | `completed` | Boolean; initially `false` |
| Item | `visibility` | String: `everyone` (app default) or `onlyMe` |
| Assignment | `item` | Pointer → Item |
| Assignment | `member` | Pointer → Member |
| Assignment | `role` | String: `responsible` or `attending` |
| Busy_Block | `family` | Pointer → Family |
| Busy_Block | `item` | Pointer → Item |
| Busy_Block | `member` | Pointer → Member |
| Busy_Block | `kind` | String: `task` or `event` |
| Busy_Block | `dueAt` | Date; optional, tasks only |
| Busy_Block | `startsAt` | Date; required for event blocks |
| Busy_Block | `endsAt` | Date; optional, events only |
| Busy_Block | `allDay` | Boolean; `true` for all-day events, otherwise `false` |

Every listed field is created before using the app, because client requests will
not be allowed to add columns. Authentication uses the built-in `_User` class.
The [ER diagram](docs/er-diagram.mmd) also retains planned repeat rules, saved
views, and stored wall-display settings; these are not required for current
setup. Diagram labels are uppercase; use the class names in this table in
Back4App, especially `Busy_Block`. See the official
[Back4App Database Browser guide](https://www.back4app.com/docs/parse-dashboard/core/database-browser)
for class, column, security, and index controls.

### 2. Add the indexes

In Back4App's **Database → Index Manager**, create a **unique, sparse index
on `Member.user`**, or ask the database administrator to create it.

- **Unique** ensures that an account can only be linked to one member.
- **Sparse** allows multiple members without a login account.
- Members without an account must omit `user`, rather than store `null`.

The MongoDB field for this Parse pointer is `_p_user`; the dashboard may show
the logical name `user`. Verify that both Unique and Sparse are enabled.
Existing duplicate account links must be resolved before creating the index.

For `Assignment`, create a **unique compound index** on `item`, `member`, and
`role`, with all three fields ascending. A suggested name is
`unique_item_member_role`. For a MongoDB-backed Parse app, the index keys are:

```json
{ "_p_item": 1, "_p_member": 1, "role": 1 }
```

Set **Unique** to true and leave **Sparse** off. This prevents duplicate triples
for the same item while allowing one member to have both roles. A normal
non-unique index does not provide that protection. Remove existing duplicate
triples before creating the index. If Index Manager does not offer the required
unique options, ask the app's administrator or Back4App support to create it.

For `Busy_Block`, create a **unique compound index** on `item` and `member`,
both ascending. A suggested name is `unique_busy_block_item_member`:

```json
{ "_p_item": 1, "_p_member": 1 }
```

Set **Unique** to true and **Sparse** to false. Remove existing duplicate
item/member pairs first. This keeps one block per involved member even when
requests are retried; roles do not need separate blocks.

Parse documents the `_p_` names for
[pointer indexes](https://docs.parseplatform.org/defined-schema/guide/#indexes).
MongoDB documents [compound unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/)
and why existing duplicates must be resolved first.

### 3. Configure class-level permissions (CLPs)

For the five planner classes, allow the following operations for
**authenticated users only**. Disable public access and client **Add Field**.

| Class | Authenticated operations |
| --- | --- |
| Family | Find, Get, Create, Update, Delete |
| Member | Find, Get, Create, Update, Delete |
| Item | Find, Get, Create, Update, Delete |
| Assignment | Find, Get, Create, Update, Delete |
| Busy_Block | Find, Get, Create, Update, Delete |

Authenticated access permits signed-in requests to reach these classes; record
ACLs below determine which family's data and which private details they can
access.

For `_User`, use these permissions:

| Operation | Allow |
| --- | --- |
| Create | Public, so signed-out users can sign up |
| Find, Get | Authenticated users, for username lookup |
| Update | Authenticated users, so accounts can save their sharing ACL |
| Delete, Add Field | Disabled for clients |

Keep each account's write ACL restricted to its own `objectId` and retain
Parse's default email protections. New signups receive owner read/write and
public read ACL entries; the authenticated Find/Get CLPs restrict username
lookup to signed-in users. Existing accounts with private read ACLs need the
same read access before they can be found by username. Keep private profile
data out of these readable account records.

### 4. Check sharing

The services assign record access control lists (ACLs) automatically:

| Records | Read access | Write access |
| --- | --- | --- |
| Family and Member | All linked family accounts | Linked adult accounts |
| Shared Item and its Assignments | All linked family accounts | All linked family accounts |
| Private Item and its Assignments | Original creator's account only | Original creator's account only |
| Busy_Block | All linked family accounts | Original creator's account and linked adult accounts |

Members without accounts have no login or ACL entry, but they can still be
assigned. Adding a linked account updates access on the family's existing
Family, Member, shared Item, shared Assignment, and Busy Block records. Private
Items and their Assignments keep their creator-only ACLs. Existing Busy Block
entries are preserved, including write access for a child creator. If sharing
fails, adding the same username again repairs access without creating another
Member.

Try the signup and sharing steps above with two separate accounts. Confirm
that the second adult can see existing items and add members. A linked child
can read and update shared items and assignments, but has no write access to
existing Family or Member records.
An unrelated account should not be able to access the family's records.

Back4App enforces the configured CLPs, ACLs, and unique indexes. Adult-only
member creation, date validation, allowed assignment roles, and checks that an
item, creator, and assigned members belong to the selected family are implemented
in browser services. Direct API requests can bypass these service checks. A
String column does not enforce allowed role or visibility values.

Two privacy tradeoffs keep this version small enough to explain:

- Changing a shared item's privacy is creator-only in the browser service.
  Shared Items are writable by all linked accounts, so a direct API request
  can bypass that rule. Correctly restricted private Item and Assignment ACLs
  are enforced by Back4App.
- Adult accounts can write Busy Blocks so they can share existing placeholders
  with newly linked accounts. That permission also lets adults change or delete
  those blocks through the API; it grants no access to the private Item.

Use server-side validation if these service rules must be enforced against
direct requests. The current client-managed saves can leave partial updates
and require a retry, as described above.

### 5. Verify against the shared Back4App app

Run these checks with your group's accounts after configuring the database:

1. Add a task on **My Day**. Under **People**, make several members responsible
   and several attending, including a member without an account. Refresh and
   confirm that **My Day** shows the names under the correct labels.
2. Inspect `Assignment` in the dashboard. Each selected item/member/role triple
   should have one record. Confirm the unique index exists; repeated saves
   should keep the same IDs for unchanged pairs.
3. Tap the task and change who is on it: add a member, move a member from
   responsible to attending, then set everyone to **Not involved**. Refresh
   after each save and confirm the stored rows match the selections.
4. Add a new linked adult and child after assignments exist. In separate browser
   sessions, confirm both accounts can read and edit the existing shared
   assignments. Confirm the adult can add members. Check the child has no write
   ACL on existing Family or Member records.
5. With an unrelated account's normal session, try reading and writing known
   Family, Item, Assignment, and Busy_Block IDs through the SDK/API. Reads must
   return no accessible record and writes must fail. Dashboard administrator
   access does not test the permissions of an ordinary account.
6. On **My Day**, tap a task and change its title, remove its date, mark it as
   important and swap who is responsible. Refresh: the task should be under
   **Urgent** with the new title and people, and in the dashboard its `dueAt`
   should be empty and `manuallyUrgent` true. Then add a task with **+** and
   confirm it appears after a refresh.
7. With **+**, add an event for today from now until an hour from now, and an
   all-day event for today. Refresh: both should be in **Schedule**. In the
   dashboard, the first has `startsAt` and `endsAt` and `allDay` false; the
   all-day one has `startsAt` at midnight, no `endsAt` and `allDay` true.

Then verify privacy with two family accounts in separate browser sessions:

1. As the creator, add a private task due today, a timed private event, and an
   all-day private event. Use distinctive titles so a leak is easy to spot.
   Assign members, including someone without an account. Refresh both sessions.
2. The creator should see full details. The other account should see locked
   **Private task** cards and **Busy** events, with the allowed dates/times and
   relevant calendar columns, but no original titles or editing controls.
   Open the wall display as the creator and confirm it also shows placeholders.
3. Inspect the records in the dashboard. Private Items and Assignments must
   have only the creator's `_User.objectId` in their ACLs. Busy Blocks must have
   the family read ACL and contain no title, note, role, or importance fields.
   Confirm one block per item/member and the unique index.
4. Using the other account's normal SDK/API session, try fetching known private
   Item and Assignment IDs directly. Neither should be accessible. Reading the
   associated Busy Blocks should succeed. Repeat with an adult family account:
   being an adult must not reveal private details. Dashboard access uses
   administrator privileges and does not prove these restrictions work.
5. As the creator, reschedule and reassign an item, then leave it unassigned.
   Confirm blocks follow the dates and people, and unassigned items use the
   creator's member. Repeated saves should keep unchanged block IDs.
6. Complete a private task and confirm its placeholder disappears for the other
   account. Reopen it as the creator and confirm the placeholder returns.
   Switch an item to shared and back to private, checking both details and ACLs.
   Delete it, test Undo, then delete again and let Undo expire: its Assignments
   and blocks should be removed before the Item.
7. Add a new linked adult and child after private items exist. Both should see
   existing placeholders after refreshing, while private details and Assignments
   remain readable only by the creator. Include a child-created private item
   to check that its creator retains write access to the blocks.

Partial saves, retries, and cleanup failures are also covered by the automated
tests below. Those tests replace the network; they do not verify hosted settings.

## Development commands

Run these from `family-planner/`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm test` | Run service, planning, and component-rendering tests |
| `npm run lint` | Run Oxlint |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build after building |

The automated tests use the actual Parse SDK with mocked network responses.
They cover assignment validation, both roles, members without accounts,
pagination, partial-save retries, deletion order, privacy ACL requests, Busy
Block synchronization, and new-account sharing. Component-rendering tests
check placeholder text and the absence of editing controls. These tests do not
configure or verify hosted indexes, ACL enforcement, CLPs, or interactive
browser behavior. Run the live checks above separately.

## Project structure

```text
src/
  App.jsx       # Login session, current member/family, and routes
  pages/        # My Day, Auth, Family, and Setup pages. Items (no route) and
                #   Overview (not in the navigation) are to be merged into My Day
  components/
    layout/       # Navigation and application layout
    family/       # Family/member forms and avatars
    calendar/     # Calendar layout, date selection, event tiles, and task list
    items/        # Shared task/event cards, forms, and editing dialog
    assignments/  # Selecting and displaying responsible and attending members
    myDay/        # Personal My Day overview and section composition
    wallDisplay/  # Wall display section composition
    shared/       # Reusable form and dialog components
  services/
    core/         # Shared Parse client setup
    auth/         # Accounts, login, logout, and sessions
    family/       # Families, members, avatars, access, and combined family data
    items/        # Task/event persistence, Busy Blocks, and deletion with Undo
    assignments/  # Responsible and attending assignments
    planning/     # Calendar, My Day, and wall-display logic
tests/          # Service, planning, and rendering tests; Parse persistence mock
docs/           # ER diagram with implemented classes and planned extensions
```

Pages load data through services. Forms keep their own input state and pass
values through callback props. Services return plain JavaScript objects;
Parse objects stay inside the service layer. An object's `id` is its Parse
`objectId`, pointer fields become referenced IDs, and date fields become
JavaScript `Date` objects or `null`.

Tasks and events both use `Item`, distinguished by `kind`. Coordinate changes
to the shared Item fields, `itemService.js`, components, and routes when
dividing work between group members.

## Design tokens

The design tokens come from Figma (Tokens Studio, Material Theme Builder) and
are available to the app as CSS variables. The names follow the Figma names:
`Schemes / On Surface` → `--schemes-on-surface`.

```css
.event-card {
  background: var(--schemes-surface-container);
  color: var(--schemes-on-surface);
  box-shadow: var(--m3-elevation-light-1);
  font-family: var(--material-theme-body-large-font-family);
}
```

The **Light** theme is applied by default; the other themes override only the
`Schemes` colors. Set `data-theme` on an element to switch theme for
everything inside it, e.g. `<html data-theme="dark">`. Available themes:
`light`, `light-medium-contrast`, `light-high-contrast`, `dark`,
`dark-medium-contrast`, `dark-high-contrast`.

To update the tokens from Figma, export them from Tokens Studio as multiple
files into a `tokens/` folder, run `npm run tokens`, and commit the
regenerated `src/tokens/generated/tokens.css`. It does not run automatically,
and the generated file should not be edited by hand.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| The app shows “Connect Back4App” | Fill in all three values in `.env.local`, replace the placeholders, and restart Vite. |
| Signup says sharing permissions could not be saved | The account was created. Check `_User` Update permissions, then use **Log in** with that account. |
| A username cannot be found | The person must sign up first. Check the exact username, `_User` Find/Get permissions, and the account's read ACL. |
| An added account cannot see the family | Refresh its page. If sharing failed, an adult can add the same username again to repair access without creating another member. |
| Assignments fail to load or save | Check the case-sensitive `Assignment` class and its pointer types, authenticated CLPs, record ACLs, and unique compound index. |
| A task or event was saved but its assignments failed | Tap **Save** again in the open dialog: it updates the saved item. If you closed it, tap it on **My Day** and set the people again. Do not add the item again. |
| A private item was saved but shared availability failed | Check `Busy_Block` fields, CLPs, ACLs, and its unique item/member index, then save the existing item again to repair its blocks. |
| Another account sees private details | Check the Item and Assignment ACLs: `onlyMe` is a String value, while the creator-only ACLs enforce access. Confirm you are using an ordinary account session rather than dashboard access. |
| A newly linked account cannot see old placeholders | An adult can add the same username again to repair Busy Block sharing, then refresh the other account's page. |
| A newly linked account cannot see old assignments | An adult can add the same username again to repair sharing, then refresh the other account's page. |
| An account already belongs to a family | Each account can only have one member record. Use an unlinked account, or refresh if it was just added to this family. |
| Family creation reports unconfirmed membership | Refresh before retrying; the member may already have been saved. Check the database permissions if the error continues. |
| Login survives a server restart | Parse stores the session in browser localStorage. Log out before resetting test data; restarting Vite does not clear the session. |

Family creation and sharing use several saves. A connection failure can leave
partial data or access updates. Before retrying an add without a username,
refresh and check whether the member already exists. An empty family left by
a failed creation may need cleanup by the database administrator.
