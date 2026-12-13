# Coding Guidelines: Family Planner

These guidelines turn the material from *Technical Interaction Design* (the lecture notes, the TopUps and the course's own [Coding Guidelines][cg]) into rules for this codebase. Use them in two ways:

1. **As the review checklist** for every pull request: [§0](#0-the-review-checklist).
2. **As the refactoring plan**: [§14](#14-refactoring-backlog) lists what to change, in an order that keeps the app working.

Every rule names the note it comes from, so you can defend it at the exam. It also says where our code stands today. The audit was made on `development` at `9487ac1` (4 Dec 2026), when `npm run lint` reported nothing.

**Naming update:** The personal Today page is now **My Day**: `TodayPage` → `MyDayPage`, `TodayView` → `MyDayView`, `components/today/` → `components/myDay/`, `services/planning/today.js` → `services/planning/myDay.js`, and `planToday` → `planMyDay`. The Plan Week page is now **All Tasks**: `PlanWeekPage` → `AllTasksPage`. The audit below keeps the names from the audited commit.

| Mark | Meaning |
|---|---|
| ✅ | We already do this. Keep it that way while refactoring. |
| ⚠️ | We do it partly, or in some places. |
| ❌ | We don't do it yet. |
| *House rule* | The course leaves the choice open, and this is our pick. |

---

## 0. The review checklist

Before you approve a pull request, you should be able to answer **yes** to every question. The first five are the course's own checklist, word for word ([Component Extraction Cheat Sheet][cheat]). The rest come from the notes cited next to them.

1. **Small components.** Does each component do one job, with everything in it at the same level of abstraction?
2. **State where it belongs.** Is every piece of state in the lowest component that needs it, and no lower?
3. **Clear names.** Do components have nouns for names and handlers verbs, and does every name still fit every place it is used?
4. **Parse behind a service.** Does only `services/` import Parse?
5. **No needless dependencies.** Is every new package in `package.json` worth what it costs?
6. **Behaviour unchanged** (refactoring PRs). Has someone clicked through the feature and confirmed its behaviour is unchanged? ([Service Layer][svc])
7. **Four states.** Does every screen that loads data show *loading*, *failed* (with a way to retry), *empty* and *ready*? ([Three States][three])
8. **No stale state.** Is every state update that happens after an `await`, in a timer or in a callback written as an updater function? ([Render Loop][loop])
9. **Cleanup.** Does every effect that starts a timer, a listener or a subscription return a function that stops it? ([useEffect Against a Live Backend][live])
10. **Rules on the server.** Is everything that must hold no matter what the user does enforced by an ACL, a CLP or Cloud Code, and not only in the client? ([Running Code Server-Side][server])
11. **Owned.** Can the author explain every line, whoever or whatever typed it? ([Coding Guidelines][cg], [Project Collaboration][collab])

---

## 1. How to refactor

**1.1 A refactoring changes where code lives, never what the app does.** "That is the test of a refactoring: the behaviour does not change, only where the code lives." ([Service Layer][svc])

**1.2 One move per branch and per pull request, working from the leaves inwards.** After every move: run the app, try the thing the moved code does, and commit. "A reviewer can check 'this moved, and nothing else changed' in a two-minute diff. Nobody can check that in a diff that touches every file." ([Service Layer][svc]) Moving files is a refactoring too, so it gets its own branch ([Code Organization][org]).

**1.3 Make it work, then make it read well, and expect several passes.** A pull request that only refactors is a normal pull request ([Cheat Sheet][cheat]).

**1.4 Follow Git Flow** ([Collaboration with Git Flow][git]):
- Branch from an up-to-date `development`.
- Open small pull requests ("Small pull requests get real reviews").
- A teammate reviews and merges, never the author. Review instead of rewriting ([Project Collaboration][collab]).
- `development` → `main` only through a PR that staff accept.
- Never break `development` or `main`: pull, build and run before you merge.

**1.5 Keep formatting and file moves out of logic commits.** "`git blame` is how we check" who wrote what, and "a reformat … can reassign whole files" ([Project Collaboration][collab]). List pure-format commits in `.git-blame-ignore-revs`.

**1.6 Check every refactoring the same way.**
```sh
npm run build                     # production build
npm run lint                      # rules-of-hooks, only-export-components
grep -rl 'from "parse"' src       # must print only src/services/core/parse.js
```
For anything that awaits the server, also click through with DevTools → Network → *3G* throttling. Stale-state bugs only show up on a slow network ([Render Loop][loop]).

---

## 2. Project structure

### 2.1 Sort files by what they are
*Source:* [Code Organization][org], [Custom Hooks][custom]. ⚠️ `pages/`, `components/`, `services/`, `hooks/` and `utilities/` exist, but `hooks/` and `utilities/` hold one file each so far (`useItemForm.js`, `itemForm.js`), and `services/` still holds code that never talks to the backend (row 3 of §14).

```
src/
├── pages/        one file per <Route>: the screens
├── components/   the pieces pages are built from, in a folder per feature
│   ├── today/  items/  calendar/  family/  assignments/  layout/
│   └── (shared building blocks used by several features at the top level)
├── hooks/        custom hooks, one per file: useLoadingFromDB.js, useItemForm.js, …
├── services/     ONLY code that talks to Parse, one service per Parse class
├── utilities/    plain JS with no Parse and no React: planning rules, dates
├── theme/        MUI theme and M3 helpers
└── tokens/       design tokens (tokens.css, edited by hand)
```

- **`services/` is "the code that talks to the backend"** ([Code Organization][org]).
  - These files talk to no backend, so they move to `utilities/`: `services/planning/today.js`, `services/planning/calendar.js`, `services/planning/wallDisplay.js` and `services/family/avatars.js`.
- **A page is what a `<Route>` draws.** Everything else is a component ([Code Organization][org]).
- **A component used by only one other component lives in a folder with it.** A component that any feature could use stays at the top level of `components/` ([Code Organization][org]). `MemberAvatar` is used by the items, assignments and family components, and `People`/`BusyPeople` by every item card, so they belong with the shared building blocks.
- **No organisation is final.** Move files when the app grows in a new direction ([Code Organization][org]).

### 2.2 One component per file, named after the component
"One component per file, with the same name, so that searching for a component and opening its file are the same thing" ([Code Organization][org], [Coding Practices][cp]).

❌ In our code:
- `components/today/TodaySections.jsx` defines `ItemCard`, `Section` and `TodaySections`.
- `pages/FamilyPage.jsx` defines `PageHeading` and `SectionHeading`.
- `components/assignments/People.jsx` defines `RoleLabel`.

### 2.3 Delete code nobody runs
"Remove unused code and props" ([More Clean Code][clean]). A small app built well beats a big one built roughly ([Project Collaboration][collab]). ✅ Done: all of it has been removed. None of it was reachable from the navigation:

| File | Why it is dead |
|---|---|
| `pages/ItemsPage.jsx` | No `<Route>` draws it. |
| `components/items/NewItemForm.jsx` | Only `ItemsPage` uses it. |
| `pages/OverviewPage.jsx` and the `/overview` route | It is not in the navigation. It links to `/items`, which has no route, so the link shows *Page not found*. |
| `components/items/Item.jsx`, `components/assignments/AssignmentForm.jsx`, `components/assignments/AssignmentFields.jsx` | Only the two pages above use them. |
| `src/assets/hero.png`, `react.svg`, `vite.svg` | Vite scaffolding that nothing imports. |
| `src/App.css`, `src/index.css` | Empty placeholders. Remove the files and their imports. |
| `@mui/x-scheduler` in `package.json` | No file imports it. It is a beta package ("No needless dependencies", [Libraries][libs]). |

`pages/PlanWeekPage.jsx` is a "coming soon" page with its own tab in the navigation bar. Before the hand-in, either build it or remove the tab: an empty destination is a dead end for the user.

---

## 3. Components

### 3.1 Small components, one job, one level of abstraction
*Source:* [Cheat Sheet][cheat] Q1, [Coding Guidelines][cg] ("Keep components small"), [Component Extraction Guide][guide] (Single Level of Abstraction). A JSX block longer than 20–30 lines is a candidate for extraction ([Guide][guide]). If you need to scroll to see a whole component, it does more than one thing.

✅ `ItemDialog.jsx` had 682 lines, 17 `useState` and 7 `useRef` calls, form validation, focus management and two separate views. It was split along the boxes you can see on screen ([Finding the Components][find]), and the shell is now 93 lines:

| File | What it draws or does | Lines |
|---|---|---|
| `items/ItemDialog.jsx` | The `Dialog` shell. It switches between the two views. | 93 |
| `items/ItemForm.jsx` | The main view: kind, title, When, Important, Private, People row, Delete. | 167 |
| `items/TaskWhenFields.jsx`, `items/EventWhenFields.jsx` | The *When* section, one per kind. They are different things, not one with `if (isTask)`. | 71, 63 |
| `assignments/PeoplePicker.jsx`, `assignments/RoleSummary.jsx` | "Who is involved?" | 113, 27 |
| `DialogTopBar.jsx`, `DialogSectionHeading.jsx`, `SwitchRow.jsx`, `DateField.jsx`, `TimeField.jsx`, `Hint.jsx` | Shared building blocks. | 10–27 each |
| `hooks/useItemForm.js` | The form's state, the toggles and saving. It returns values and handlers, never JSX ([Custom Hooks][custom]). | 121 |
| `utilities/itemForm.js` | The form's rules as plain functions: the starting values, the end-time suggestion, the checks before saving. | 84 |

⚠️ `TodayPage.jsx` (230 lines) and `FamilyDayCalendar.jsx` (225 lines) come next. Most of their length is loading code ([§5.1](#51-every-page-that-loads-data-uses-one-hook)) and `sx` blocks ([§10](#10-styling)).

### 3.2 Extract a block when it repeats, or when the page reads better with just its name
Use the decision tree and the four tests (Name, Halves, Repeat, Level) in the [Cheat Sheet][cheat]. "When unsure, leave it. Extracting later takes five minutes; a component nobody needed stays forever." Don't make a component for every `<div>`.

### 3.3 Repeated patterns become components
"Extract repetitive patterns into a separate component" ([Coding Guidelines][cg]). "If you copy-paste the same styling pattern more than twice, extract a component" ([Guide][guide]).

❌ Repeats in our code:

| Pattern | Where it is repeated | Extract as |
|---|---|---|
| An error line plus a *Try again* button | `App.jsx`, `TodayPage.jsx`, `CalendarPage.jsx`, `FamilyPage.jsx`, `WallDisplayPage.jsx` | `LoadError` (`message`, `onRetry`) |
| The `role="status"` loading line | the same five files | `LoadingMessage` |
| Page and section headings | `FamilyPage` has its own pair; `TodayView`, `WallDisplayPage` and `CalendarPage` each do it differently | `PageHeading`, `SectionHeading`, used by every page |
| A card with an action area under the content | `TaskCard.jsx` and `EventCard.jsx` repeat the same structure and the same comment | `TappableCard` |
| `component="ul" role="list"` plus a list-style reset | `TodaySections`, `PeoplePicker`, `CalendarMemberColumn`, `CalendarEventsPanel`, `CalendarTaskList` | `PlainList` |
| A red error line in a form | `AddMemberForm`, `FamilyForm`, `ItemForm`, `TodayView` | `FormError` |

### 3.4 Names
*Source:* [Cheat Sheet][cheat] Q3, [Finding the Components][find], [Forms][forms], [Intro to React][intro].

- **Components are nouns for things on the screen. Functions that do something are verbs.**
- **A prop that reports an event is called `on…`. The function that handles it is called `handle…`.** "`on…` is what the prop is called, `handle…` is what the function is called" ([Forms][forms]).
  - ⚠️ These handlers don't follow it yet:
    - `TodayView`: `openDialog`, `closeDialog`, `saveItem`, `deleteFromDialog`
    - `FamilyDayCalendar`: `openMemberEvents`, `openEventDetails`, `closePanel`
  - Rename them to `handleOpenDialog`, `handleOpenEvent` and so on.
- **A name must still fit every place it is used** ("The name lies to the next reader", [Cheat Sheet][cheat]). ⚠️ These don't:

| Now | The problem | Rename to |
|---|---|---|
| `TodaySections` (default export) | Only the wall display uses it. | `WallDisplaySections` |
| `Section` (named export from the same file) | It is the Today page's section, with its own job. | `ItemSection`, in its own file |
| `components/family/Member.jsx` | It draws one row of the members list, and it shares a name with the Parse class `Member`. | `MemberRow` |
| The styled `Item` in `NavigationBar.jsx` | It shadows the `Item` component. | `NavItem` |
| `services/planning/today.js` | It also holds the item dialog's form parsing (`readItemForm`, `dateInput`, `timeInput`, `fitsItemForm`, `rolesOf`). | Split it: `utilities/planning/today.js` and `utilities/itemForm.js` |

### 3.5 Hand down only what the child needs
"Hand down what the child needs to know, and a way to tell you something happened. Nothing else." ([Extracting Components and Where the State Goes][lift]). Destructure props in the signature ✅ ([Intro to React][intro]). Pass data the component *uses* as props, and markup it only *places* as `children`.

⚠️ In our code:
- **`TodayView` takes 19 props**, most of them only to pass on to the dialog and the sections. The [Guide][guide] warns against an extraction that needs more than 8 props. Once the page's data lives in a hook ([§5.1](#51-every-page-that-loads-data-uses-one-hook)), `TodayPage` can draw the sections itself and `TodayView` goes away.
- **`Section` gets a `cards={{…}}` bundle that it spreads into every `ItemCard`.** A reader can't see what each card receives. Pass named props.
- **Every `ItemCard` gets the whole `members` and `assignments` lists** and works out its own people with `peopleOf`. Work out `people` in the parent and hand each card only its own.

### 3.6 An extraction moves JSX, and whatever it used from outside becomes a prop
Cut, list what it used, leave the state where it was, leave the `key` at the call site, click through ([Cheat Sheet][cheat]). A wrapper around an input takes `value` and `onChange` and passes up plain values, not events ([Finding the Components][find]). ✅ `DateField` and `TimeField` already unwrap `event.target.value`.

### 3.7 JSX
- Use a fragment rather than a wrapper `<div>` ([Intro to React][intro]).
  - ⚠️ `AddMemberForm.jsx` and `FamilyForm.jsx` wrap their submit `Button` in a bare `<div>`. Use the `Stack`'s `alignItems` instead.
- Prefer elements with meaning (`section`, `ul`/`li`, `header`, `time`, `form`, `button`) ✅ ([HTML TopUp][html]).
- Key list items by database id, never by index ✅ ([Forms][forms]).
- **Conditional rendering** ([Conditional Rendering][cond]):
  - `if` with an early return for a decision about the whole screen;
  - `? :` to choose between two things;
  - `&&` only for "something or nothing";
  - never a bare number on the left of `&&` ✅.
  - ⚠️ Nested ternaries are hard to read: `App.jsx:107` (`loading ? … : error ? … : <Routes>`), `FamilyPage.jsx:134–143` and `TaskWhenFields.jsx:42–46` (the hint's three texts). Use early returns, or extract the branches into components.
- Give buttons that don't submit `type="button"` ✅ ([Forms][forms]).

---

## 4. State

**4.1 State lives in the lowest component that needs it.** When siblings share it, lift it to their closest common parent ([Cheat Sheet][cheat], [Extracting Components and Where the State Goes][lift]). ✅ `App` owns the user, member and family, and each page owns its data.

**4.2 Props go down, callbacks come up.** Never pass `setX` together with the data so that a child can work out the parent's new state ✅ ([Extracting Components and Where the State Goes][lift]).

**4.3 Never store what you can compute.** "A value you can work out from state should not be state itself" ([Forms][forms], [useEffect][effect]). ✅ `WallDisplayPage` derives `loading` from `data` and `error`. ✅ `TodayPage` stores the section ids on purpose, so that a ticked task doesn't jump; the comment says why. ✅ `useItemForm` keeps one value per optional field: `taskDate`, `time` and `ends` are `null` when removed and `""` when shown but empty, so there is no `has…` flag to keep in step.

**4.4 Never mutate state or props.** Make new arrays and objects with spread, `map` and `filter`, and copy before you `sort` ✅ ([Component State][state], [JavaScript TopUp][js]).

**4.5 When time passes between reading state and writing it, use an updater function.** That means after an `await`, in a timer, or in a live-query callback ([Render Loop][loop]).
- ✅ `TodayPage` uses updaters throughout.
- ⚠️ `FamilyPage.jsx:59` works out `alreadyInFamily` from `members` *after* `await addMember(…)`, so it reads that render's copy. Compute it inside the updater, or before the `await`.

**4.6 Write to the database first, then update state** ([Replacing localStorage][parse]). The exception is an optimistic update: show the change at once and roll it back with an updater function if the server refuses ([Render Loop][loop]). ✅ Task ticks are optimistic. `useItemDelete` removes the item and its assignments from page data after database deletion succeeds; the item is hidden while the request runs.

**4.7 Drop answers that arrive for an old input.** Set an ignore flag in the effect's cleanup ([Render Loop][loop]). ✅ Every loader does this, but it is called `active` in some files and `cancelled` in others. It disappears into the hook in [§5.1](#51-every-page-that-loads-data-uses-one-hook).

**4.8 Disable the controls while a request is pending,** so a second click can't start a second request ✅ ([Render Loop][loop], Fix 2).

**4.9 Every input is controlled, and its state starts at `""`** ✅ ([Forms][forms]). An optional field that isn't shown has the state `null` instead, and its input isn't drawn ([§4.3](#4-state)). Use refs only for what the screen doesn't depend on: focus, measuring, timer ids ✅ ([Hooks][hooks], [useRef][ref]).

---

## 5. Effects and custom hooks

### 5.1 Every page that loads data uses one hook
"Every page that loads something repeats the same lines … Moving state out of a component needs a hook" ([Custom Hooks][custom]).

✅ `hooks/useLoadingFromDB.js` replaces the copied 20–25-line `useEffect` (loading, error, ignore flag and reload counter) in `CalendarPage`, `AllTasksPage`, `MyDayPage` and `FamilyPage`.
- ⚠️ `App.jsx` keeps its own. Its loader signs out a login that has expired, three other handlers also set the member and family, and it turns loading on by hand at sign-in so the old screen doesn't flash. Bending the hook to fit would make it bigger and harder to explain.
- The dead `pages/ItemsPage.jsx` keeps its copy until row 2 deletes it.

Write it once. The hook below is the course's `useLoadingFromDB` with two changes. It adds the ignore flag from [Render Loop][loop]. It also returns `setDbObject`, because Today and Family change their data after a save.

```js
// src/hooks/useLoadingFromDB.js
import { useEffect, useState } from "react";

export function useLoadingFromDB(dbLoaderFunction, dbObjectId) {
  const [dbObject, setDbObject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const loaded = await dbLoaderFunction();
        if (!ignore) setDbObject(loaded);
      } catch (err) {
        if (!ignore) setError(err.message);
      }
      if (!ignore) setLoading(false);
    }
    load();

    return () => {
      ignore = true;
    };
    // dbLoaderFunction is a new function on every render; the id says when to load again.
  }, [dbObjectId, reloadCount]);

  function reload() {
    setReloadCount((count) => count + 1);
  }

  return { dbObject, setDbObject, loading, error, reload };
}
```

```jsx
// CalendarPage, after
const { dbObject: calendarData, loading, error, reload } =
  useLoadingFromDB(() => loadFamilyData(family), family.id);
```

Ours goes a little further than the sketch. It takes a list of keys instead of one id, because My Day reloads when the family or the member changes. It takes a starting value, so Calendar and All Tasks, which read their lists on every render (also while loading and after a failure), need no null checks. It also takes the page's own text for an error that has no message. It reads `load` and that text through `useEffectEvent`, so they aren't dependencies and lint stays clean. The price is that lint can no longer check `load`: every value it reads that can change must be in the keys.

The course says "write the specific hook first", and staying with specific hooks is "a fine choice" ([Custom Hooks][custom]). So a `useToday(family, member)` that wraps the generic hook together with Today's save, tick and delete handlers is also fine.

### 5.2 Rules for every custom hook
*Source:* [Custom Hooks][custom], [Hooks][hooks].
- Its name starts with `use`. That is how the linter knows to check the rules of hooks.
- It calls hooks only at the top level, and only components and other hooks call it.
- **It returns data and functions, never JSX.** A hook that returns `<p>Loading…</p>` is really a component.
- One hook per file, in `src/hooks/`.
- It receives *a function to call later*: `() => loadList(id)`, not `loadList(id)`.

### 5.3 An effect that starts something also stops it
This covers timers, event listeners, subscriptions and observers. Never leave out the dependency array: an effect without one is "the fastest way to run out of cloud credits" ([useEffect Against a Live Backend][live], [Efficient Communication][eff]). ✅ `FamilyDayCalendar` disconnects its `ResizeObserver`. ✅ `watchWallDisplay` clears its timers and listeners.

**5.4 Effects are for the outside world, not for computing values** ([useEffect][effect]) ✅. Never write `useEffect(async () => …)`; declare the async function inside the effect ✅ ([Replacing localStorage][parse]). StrictMode is on, so effects must survive running twice ✅ ([useEffect][effect]).

**5.5 Put tricky plumbing in a hook.** "The tricky part has one home" ([useRef][ref]).
- `watchWallDisplay` touches `document` and `window`, so it isn't a service. Wrap it as `hooks/useWallDisplayData.js`.
- `useItemDelete` shares immediate deletion, page data cleanup and deletion progress across My Day, Calendar and All Tasks.
- Poll only screens that show shared data, only while they are open, and every few seconds or more. Start with polling and move to push only when users would notice the delay ✅ ([Efficient Communication][eff]).

---

## 6. Remote data: the four states

**6.1 Every component that fetches renders loading, failed, empty and ready** ([Three States][three]). ✅ Every page has loading and failed states. ✅ Today and Calendar have empty states ("Nothing for you right now.", "No tasks for this date."). Keep all four when moving pages onto `useLoadingFromDB`.

**6.2 *Failed* is never optional.** It says what went wrong, offers *Try again*, and keeps what the user typed. A `catch` that only logs to the console is a bug ✅ (there is no `console.*` in `src`) ([Three States][three], [Running Code Server-Side][server]).

**6.3 Show progress when the wait is longer than about 0.5 s** ([Visibility of system status][h-status]). Don't flash a spinner for answers that take 200 ms ([Three States][three]).

---

## 7. Services: talking to Parse

**7.1 Only `services/` imports Parse** ✅. The check is `grep -rl 'from "parse"' src` ([Service Layer][svc]). Keep it that way when moving the planning code out.

**7.2 Services return plain objects, so no component ever calls `.get()`** ✅. Every service has its `toX` mapper ([Service Layer][svc], [Replacing localStorage][parse]).

**7.3 A service knows nothing about React or the UI.** It takes arguments and returns data, or throws. It never alerts ✅ ([Service Layer][svc]). ✅ The `error.field` convention in `memberService.js` (`fieldError`) puts each error under its form field. Use it for every form.

**7.4 Name services and their functions in the app's words, not the database's** ✅ (`addMember`, `saveAssignments`, `setItemCompleted`).

**7.5 One service per kind of thing; a service queries only its own class** ([Service Layer][svc]).

⚠️ In our code:
- **The Parse classes are declared again in several files.** `Parse.Object.extend("Item")` appears in `itemService`, `busyBlockService`, `memberService` and `assignmentService`. `"Family"` appears in four files and `"Member"` in five. `memberService` also queries `"Member"` by string in places. Declare each class once, in its own service.
- **`memberService.addMember` (`memberService.js:49–134`, 86 lines)** validates the input, looks up the account and saves the member. It then queries `Family`, `Item`, `Assignment` and `Busy_Block` directly and rewrites all their ACLs (`:104–131`). That last part belongs to the services that own those classes, or better on the server ([§8.3](#83-use-a-family-role-instead-of-listing-every-member-in-every-acl)).

**7.6 Fewer and smaller requests** ([Efficient Communication][eff], [Async TopUp][async]):
- **Count the requests for each user action** in the Network tab.
  - ⚠️ Saving an edited task from the Today dialog takes about ten round trips. `updateItem` fetches the item and the family's members, saves, then reloads the item's assignments and busy blocks. `saveAssignments` then fetches the *same item and the same members again* before loading, saving and reloading the assignments.
  - The page already has the members, so pass them in, or do the whole save in one Cloud Code function ([§8.2](#82-what-must-always-hold-runs-in-cloud-code)).
- **Start independent requests together with `Promise.all`.** "The part worth remembering" ([Async TopUp][async]).
  - ✅ `loadFamilyData`.
  - ❌ `memberService.js:106–113` runs three independent queries one after another.
- **No N+1 queries** ✅. Assignments for many items are loaded in one `containedIn` query. Use `include()` whenever a screen needs a pointed-to object, and `select()` when it needs only a few fields ([Efficient Communication][eff]).

**7.7 Logic that is not about the backend lives in `utilities/` and stays independent of database access** ✅. The planning rules are already plain functions of loaded data ([Service Layer][svc]).

⚠️ Don't duplicate them:
- `wallDisplay.js:7–29` re-implements `isOnDay`, `timeInDay` and `byTitle` from `today.js`.
- `calendar.js` builds the day boundaries twice more (`isOnDate`, `layoutDayEvents`).
- `today.js` formats dates as `"en-GB"`, while `CalendarPage.jsx`, `CalendarDateSelector.jsx` and `FamilyDayCalendar.jsx` use the browser's locale (`toLocaleDateString(undefined, …)`), so the two pages show dates differently.

Put the day boundaries, sort orders and formatters in one `utilities/dates.js`, with one locale.

---

## 8. Permissions and server-side code

**8.1 Keys and secrets** ([Replacing localStorage][parse], [Authorization and ACL][acl], [Deploying Cloud Code][deploy]):
- ✅ The App ID and the **JavaScript key** go in `.env.local`, never the master key.
- ✅ `.env.local` is git-ignored and `.env.example` is committed.
- The JavaScript key is *public*: "They identify your app, and they prove nothing about the person using it". ACLs and CLPs are what protect the data.
- `VITE_` variables end up in the bundle, so a real secret never goes in one.

### 8.2 What must always hold runs in Cloud Code
"The client belongs to the user; the server belongs to you. Anything that must hold no matter what the user does runs on the server." "A check written in a component is a check *the user agreed to run*." ([Running Code Server-Side][server])

❌ In our code:
- **The privacy rule is enforced only in the client.** `itemService.js:147` refuses when someone other than the creator changes an item's privacy. But a shared item gives every family member write access (`familyAccess.js:25`), and write access allows changing the object's fields and ACL. So any family member's client can bypass the check. Enforce it in `beforeSave("Item")` by comparing with `request.original`.
- **Deleting an item takes three separate requests** (`itemService.js:186–190`: assignments, then busy blocks, then the item), which can stop halfway. "A pointer is a foreign key that nobody checks": put the cascade in `beforeDelete("Item")` ([Relationships][rel], [Running Code Server-Side][server]).
- **Busy blocks are derived from private items** (`syncBusyBlocks`, with retry loops and "was saved, but …" error messages). That is a consequence of a save, which belongs in `afterSave("Item")` and `afterSave("Assignment")`. The many partial-failure messages in our services are a symptom of doing transactional work in the client.
- **There is no `backend/` folder yet.** Keep Cloud Code in the repo at `backend/cloud/main.js`, so it is reviewed in pull requests, and deploy it from `main` ([Deploying Cloud Code][deploy]).

```js
// backend/cloud/main.js: a sketch to adapt and test, not drop-in code
Parse.Cloud.beforeDelete("Item", async (request) => {
  const item = request.object;
  const [assignments, blocks] = await Promise.all([
    new Parse.Query("Assignment").equalTo("item", item).findAll({ useMasterKey: true }),
    new Parse.Query("Busy_Block").equalTo("item", item).findAll({ useMasterKey: true }),
  ]);
  await Parse.Object.destroyAll([...assignments, ...blocks], { useMasterKey: true });
});
```

### 8.3 Use a family role instead of listing every member in every ACL
The course's own example of a role is "a family, a team" ([Authorization and ACL][acl], *Advanced: roles*).
- **Today:** `createFamilyACL` lists every member's account in every ACL. Adding one member rewrites the ACL of the family, every member, every shared item, every assignment and every busy block, as "several saves, not a transaction" (`memberService.js:127`).
- **With a role:** use a `Family-<id>` role, plus an adults' role for write access, in the ACLs. Adding a member is then one change to the role's users.
- **Cost:** this changes the data model and needs a migration of the existing rows. Decide it as a group, and write the decision in the report ([Report Structure][report]).

**8.4 Set an ACL on every object when it is created; children don't inherit them** ✅ ([Authorization][acl], [Relationships][rel]). ACLs are not retroactive, so rows from before a permission change have to be repaired by hand.

**8.5 Make the interface honest about permissions.** A blocked update can still come back as a success ([Authorization][acl]). Work out `canWrite` from the ACL in the `toX` mapper, and disable controls with it. Today we infer it from `memberType` and `createdBy`, which only stays correct as long as it matches the ACL rules exactly.

**8.6 Limits: everything that grows needs a limit you chose, written twice with the same number** ([When Users Break Your App][break]).
- ❌ Titles have no length limit, and nothing limits the number of items or members.
- Enforce the limit in `beforeSave`, and explain it in the client with `maxLength` plus a counter.
- Clear an input only after the save succeeds ✅ (`AddMemberForm`).
- Show a field's error on blur or submit, not on the first keystroke ✅.

---

## 9. Routing

**9.1 Check access in one place, not in every page** ([Protecting Routes][protect]).
- ✅ The login check is a single early return in `App`.
- ❌ The "has a family" check is repeated in five routes (`App.jsx:120–146`): `family ? <Page /> : <Navigate to="/family" replace />`.
- Make it one layout route. Pass `family` as a prop; state that lives in the component, unlike `Parse.User.current()`, re-renders when it changes ([Protecting Routes][protect]).

```jsx
// components/layout/RequireFamily.jsx
export default function RequireFamily({ family }) {
  if (!family) return <Navigate to="/family" replace />;
  return <Outlet />;
}

// App.jsx
<Route element={<RequireFamily family={family} />}>
  <Route path="/" element={<TodayPage key={family?.id} family={family} member={member} />} />
  <Route path="/calendar" element={<CalendarPage key={family?.id} family={family} />} />
  …
</Route>
```

**9.2 Share a frame with a layout route and `<Outlet />`** ([Routing in React][routing]). The navigation bar is hidden on the wall display with `useMatch` and a four-part condition (`App.jsx:166`). A layout route containing `<Outlet />` and `<NavigationBar />`, with the wall display outside it, says the same thing structurally.

**9.3 Routing basics** ([Routing in React][routing], [Publishing on GitHub Pages][pages]):
- Use `<Link>` for every link inside the app ✅. Use `useNavigate` when code decides where to go ✅.
- Keep a `*` catch-all route ✅, `basename` from Vite's `base` ✅, and the `404.html` copy in `npm run build` ✅.
- Write URLs in lowercase kebab-case ✅ (`/plan-week`, `/family/display`) ([More Clean Code][clean]).
- **A URL is not a permission.** The ACL decides what comes back.

---

## 10. Styling

**10.1 Colours and type come only from the theme and tokens** ✅. "Do not hardcode colors ad hoc" ([Coding Guidelines][cg]). There is not a single hex value in the components: `tokens.css` holds the colours from our Figma design and is read through `scheme()`. Keep it that way.

**10.2 How a component looks everywhere belongs in the theme** ✅. There are overrides for buttons, cards, checkboxes, the FAB and others in `theme/components/`.

❌ **The keyboard focus ring is written by hand in eight places, in two colours.**
- `primary.main`: `CalendarMemberColumn`, `CalendarEventTile`, `CalendarEventsPanel`, `FamilyDayCalendar`, `WallDisplayPage`
- `secondary`: `ItemForm`, `AvatarPicker`, `NavigationBar`

Move it into the theme (`MuiButtonBase` / `.Mui-focusVisible`). That removes the repetition and the inconsistency.

**10.3 A style used in several components is factored out** ([More Clean Code][clean]). ❌ These are repeated:
- the list reset ([§3.3](#33-repeated-patterns-become-components));
- the two-line clamp (`CalendarMemberColumn`, `CalendarEventTile`);
- the page column `maxWidth: 600, mx: "auto"` (`TodayPage`, `TodayView`).

**10.4 No inline styles; style next to the component, in a scoped way.** The course says "Do not use inline styling" ([Coding Guidelines][cg], [Coding Practices][cp]) and calls inline styles "the least recommended". It prefers scoped component styles, "and deleting the component deletes the style" ([Styling React Components][style]). With MUI, that is `styled()`.

*House rule* for MUI's `sx` prop, which is MUI's form of inline style:
- `sx` is fine for **a few layout properties on one element** (gap, alignment, margins, about three properties).
- A longer block, or one that appears twice, becomes a **named styled component**, for example `const EventTile = styled(ButtonBase)(…)` at the top of the file. `NavigationBar.jsx` already does this ✅.
- How an MUI component looks everywhere goes into a **theme override**.

⚠️ Today about 146 lines use `sx`, 40 of them in the item dialog's files. There is one plain `style={{…}}`, in `CalendarTaskList.jsx:18` ❌.

**10.5 All text uses the M3 typography variants.**
- ❌ `CalendarPage.jsx`, `CalendarTaskList.jsx` and `PlanWeekPage.jsx` use raw `<h1>`, `<h2>`, `<h3>` and `<p>` next to pages that use `Typography`, so the screens look like different apps.

**10.6 The same action looks the same everywhere** ([Consistency and standards][h-consistency]). ⚠️ In our code:
- **Main submit buttons differ:** `tonal` + `xsmall` in `FamilyForm.jsx:79`, and `contained` + `small` in `AddMemberForm.jsx:154` and `AuthForm.jsx`.
- **The private marker differs:** `LockOutlined` almost everywhere, but a 🔒 emoji in `CalendarEventsPanel.jsx:97`.
- **The ellipsis differs:** "Loading…" in some places and "Loading..." in others.

**10.7 CSS basics** ([CSS TopUp][css], [Layouts TopUp][layouts]): use flexbox first and grid for two dimensions ✅, never `float` for layout ✅, and `rem` for type. Name your own CSS classes in kebab-case ([Coding Practices][cp]).

---

## 11. JavaScript conventions

**11.1 Naming** ([Coding Practices][cp], [More Clean Code][clean]):
- PascalCase for components and their files.
- camelCase for variables, functions, props and parameters.
- *House rule:* UPPER_SNAKE_CASE for fixed values at module level.
  - ⚠️ Mixed today: `URGENT_WITHIN_HOURS` and `PIXELS_PER_MINUTE` are upper case, while `barHeight` (`NavigationBar.jsx:41`) and `minTouchTarget` (`m3.js:11`) are not.

**11.2 Prefer named functions to arrow functions where you can** ([Coding Guidelines][cg]: "This increases the readability of the code"). *House rule:* components and top-level functions are `function` declarations. Arrow functions are fine inline: in JSX props and in `map`/`filter`/`sort`. ⚠️ Rewrite these:
- the component `RoleLabel` (`People`);
- `isAvatarIcon` (`avatars.js`);
- `clockTime`, `dayLabel`, `fullDate`, `byTitle`, `byDue`, `pad`, `sameDay` and `timeInput` in `today.js`;
- the handlers `openDialog` and `closeDialog` (`TodayView`), `closePanel` (`FamilyDayCalendar`), and `roleOf` and `setRole` (`PeoplePicker`).

**11.3 Define constants as close as possible to where they are used** ([More Clean Code][clean]).

**11.4 `const` by default and `let` only when you reassign. `===` always.** *House rule*, building on the [JavaScript TopUp][js] questions. The `!= null` / `== null` checks in `itemService`, `busyBlockService` and `calendar.js` are deliberate (null *or* undefined). Write them as `value != null // null or undefined` so they don't look like slips.

**11.5 Use `async`/`await` with `try`/`catch`, not `.then` chains** ✅. Start independent calls together with `Promise.all` ([Async TopUp][async]).

**11.6 Format automatically with Prettier, on save** ([Coding Practices][cp], [More Clean Code][clean], [Starter Kit][starter]).
- ❌ The repo has no Prettier config. 12 files use single quotes and the rest double quotes, and `main.jsx` has no semicolons.
- Add `.prettierrc` and `"format": "prettier --write src"`, and format everything in **one commit of its own**. List that commit in `.git-blame-ignore-revs` ([§1.5](#1-how-to-refactor)).

**11.7 Lint.** The course sets up ESLint for `react-hooks/rules-of-hooks` ([Starter Kit][starter]). Our oxlint has the same rule switched on ✅, plus `only-export-components` ✅. Keep both.

**11.8 Any file with JSX ends in `.jsx`** ✅ ([Forms][forms]).

**11.9 Before adding a package, ask:** do we need it, is it alive, can we trust it, what does it cost, and may we use it (license)? Prefer browser built-ins such as `Intl.DateTimeFormat` ✅. Let one file import a library and have the rest of the app import that file ([Libraries][libs]).

---

## 12. Comments, and code you didn't write

**12.1 Don't paste code you don't understand.** "When we point at a line, you can tell us why it is there", "whether you typed it" or not ([Coding Guidelines][cg], [Project Collaboration][collab], [Exam Structure][exam]). When an AI agent writes a pull request, review it against [§0](#0-the-review-checklist) like any other. Push back on one giant component: "*no, pull that out, I want to be able to read this*" ([Forms][forms]).

**12.2 Comments say *why*, not *what*.** The course names "redundant comments — no human would waste time to belabor the obvious" as a sign of generated code ([Coding Guidelines][cg]).
- ⚠️ Several components open with a page of prose that retells what the code does:
  - `TodayView.jsx:17–33`
  - `TodayPage.jsx:45–61`
- If a component needs that much explaining, it does too much. Split it ([§3.1](#31-small-components-one-job-one-level-of-abstraction)), then cut the comment to one line.
- ✅ Keep comments like these, which explain something the code can't:
  - why `role="list"` is set ("Safari drops the list semantics");
  - why Save and Done have their own `key`;
  - why a toggle keeps the selected role.

**12.3 No over-specification.** For example, a `z-index: 1000` in a project that uses no other z-index ([Coding Guidelines][cg]). ✅ Our z-indexes (1 and 2) are deliberate and commented.

---

## 13. How the UI behaves in code

These are the interaction-design heuristics translated into code ([Usability and Its Evaluation][usab]).

- **System status.** Show a loading state on every request and disable buttons while saving ✅. Never leave the screen still while something runs.
- **Error messages.** Plain language, no codes, say precisely what is wrong and how to fix it, placed next to the field that caused it ([Help users recover from errors][h-errors], [Match the real world][h-match]).
  - ❌ Three messages show the user system terms:
    - `authService.js:39` shows "Back4App (code): *raw Parse message*".
    - `familyService.js:57` says "check the Back4App permissions".
    - `memberService.js:97` mentions "the Member field avatarIcon" and the README.
  - Put the developer details in the error's `cause` and the log, and show the user what to do.
  - ⚠️ Pages also show the raw `error.message` from Parse (for example "XMLHttpRequest failed"). *House rule:* one function in `services/` turns Parse error codes into sentences in the app's words, and components show only those.
- **User control.** Every dialog has Cancel or Back ✅. Task and event deletion starts immediately through `useItemDelete`, with no Undo. Ask for confirmation before anything that can't be undone ([Error prevention][h-prevent]).
- **Consistency.** One word per concept ("Busy" vs "Private task" vs "🔒 Busy"), and the same component for the same action ([§10.6](#10-styling)).
- **Variants, not only the happy path** ([Tasks, Lauesen][lauesen]): empty lists, a failed request, an item someone else has just changed. ✅ The partial-save handling covers many of these. [§8.2](#82-what-must-always-hold-runs-in-cloud-code) would make most of it unnecessary.
- **Accessibility** ✅ is strong: labelled inputs, focus management, 44 px touch targets (`minTouchTarget`), `aria-*` and `role` on custom controls. **Carry every `aria-*` attribute and `role` across when you extract a component.** The accessibility audit is part of the report ([Report Structure][report]).

---

## 14. Refactoring backlog

The order goes from the leaves inwards: the safest and most mechanical changes come first. **One row is one branch and one pull request** (or several, where it says *per page*). Each row lists the section that justifies it.

| # | Change | Files | § | Risk |
|---|---|---|---|---|
| 1 | Add Prettier and format everything in one commit, listed in `.git-blame-ignore-revs` | all | 11.6, 1.5 | none |
| 2 | ✅ Done. Delete dead code and unused files (`ItemsPage`, `NewItemForm`, `OverviewPage` and its route, `Item`, `AssignmentForm`, `AssignmentFields`, Vite assets, empty CSS, `@mui/x-scheduler`) | see §2.3 | 2.3 | low |
| 3 | Move non-backend code from `services/` to `utilities/`, and update their imports | `services/planning/*`, `avatars.js` | 2.1 | low |
| 4 | ✅ Done, except `App` (see §5.1). Add `hooks/useLoadingFromDB.js`, then use it in `CalendarPage`, `FamilyPage`, `App`, `MyDayPage` and `AllTasksPage` | pages | 5.1 | low (per page) |
| 5 | Shared building blocks: `PageHeading`, `SectionHeading`, `LoadingMessage`, `LoadError`, `FormError`, `PlainList`, `TappableCard` | components | 3.3 | low |
| 6 | Move the focus ring and the repeated `sx` blocks into the theme or named `styled()` components | theme, calendar, items | 10.2–10.4 | low |
| 7 | ✅ Done. Split `ItemDialog.jsx` into one component per file, plus `hooks/useItemForm.js` | items, assignments | 3.1, 2.2 | medium |
| 8 | Today: a `useToday` hook (data, save, tick, `useItemDelete`). Draw the sections from `TodayPage` and remove `TodayView`'s pass-through props. Split `TodaySections.jsx` into `ItemSection`, `ItemCard` and `WallDisplaySections` | today | 3.5, 5.1, 5.5 | medium |
| 9 | `RequireFamily` layout route, plus a layout route for the navigation bar | `App.jsx` | 9.1, 9.2 | low |
| 10 | `utilities/dates.js`: one copy of the day boundaries, sort orders and formatters, in one locale | planning, calendar | 7.7 | medium |
| 11 | Services: declare each class once, query only your own class, `Promise.all` in `addMember`, fewer round trips per save, user-facing error wording | services | 7.5, 7.6, 13 | medium |
| 12 | Naming pass: `handle…`/`on…`, renames from §3.4, function declarations, constant case | all | 3.4, 11.1, 11.2 | low |
| 13 | Cloud Code in `backend/cloud/main.js`: `beforeSave("Item")` privacy rule, `beforeDelete("Item")` cascade, busy blocks in `afterSave`, title limit | new `backend/` | 8.2, 8.6 | high: decide as a group |
| 14 | Family role instead of per-member ACLs, with a migration of existing rows | services, backend | 8.3 | high: decide as a group |
| 15 | Before hand-in: build Plan Week or remove its tab, unify button styles and wording | nav, forms | 2.3, 10.6 | low |
| 16 | A `useFamilyData(family)` hook for My Day, Calendar and All Tasks: load with `useLoadingFromDB` and check for changes with `useFamilyPolling` in one call | pages, hooks | 5.1, 5.5 | low |

---

## Sources

The course repository is [itu-tid/itu-tid.github.io][repo]. Every rule above links to the note it comes from:

- **Structure:** [Code Organization][org], [Pulling Out the Service Layer][svc], [Finding the Components][find], [Component Extraction Cheat Sheet][cheat], [React Code Quality][guide], [More Clean Code][clean]
- **React:** [Intro to React][intro], [Hooks][hooks], [Component State][state], [Forms and Controlled Components][forms], [Conditional Rendering][cond], [The useEffect Hook][effect], [The useRef Hook][ref], [Styling React Components][style], [The Three States of Remote Data][three], [Custom Hooks][custom], [The Render Loop and Stale State][loop], [Extracting Components and Where the State Goes][lift], [React Starter Kit][starter]
- **Backend:** [Replacing localStorage with a Real Database][parse], [Authorization and ACL in Parse][acl], [Relationships Between Object Classes][rel], [Running Code Server-Side][server], [Efficient Communication][eff], [useEffect Against a Live Backend][live]
- **Routing and tooling:** [Routing in React][routing], [Protecting Routes][protect], [Libraries][libs], [Collaboration with Git Flow][git], [When Users Break Your App][break], [Deploying Cloud Code][deploy], [Publishing on GitHub Pages][pages]
- **TopUps and course documents:** [Coding Guidelines][cg], [Coding Practices][cp], [HTML][html], [CSS][css], [Layouts][layouts], [JavaScript][js], [Async][async], [Project Collaboration][collab], [Report Structure][report], [Exam Structure][exam]
- **Interaction design:** [Usability and Its Evaluation][usab], [Tasks (Lauesen)][lauesen], heuristics: [status][h-status], [match][h-match], [consistency][h-consistency], [error prevention][h-prevent], [recovering from errors][h-errors]

[repo]: https://github.com/itu-tid/itu-tid.github.io
[cg]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Coding-Guidelines.md
[collab]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Project-Collaboration.md
[report]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Report-Structure.md
[exam]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Exam-Structure.md
[cp]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/5-Coding-Practices.md
[html]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/0-HTML-the-little-you-need.md
[css]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/1-Basics-of-CSS.md
[js]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/3-Javascript-the-Language.md
[layouts]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/4-Layouts-and-Responsiveness.md
[async]: https://github.com/itu-tid/itu-tid.github.io/blob/main/TopUps/6-Async-Programming-and-Promises.md
[org]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/Code-Organization.md
[svc]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/Pulling-Out-the-Service-Layer.md
[find]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/Finding-the-Components.md
[cheat]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/Component-Extraction-Cheatsheet.md
[guide]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/Component-Extraction-Guide.md
[clean]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Structure/More-Clean-Code.md
[intro]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Intro-to-React.md
[hooks]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Hooks.md
[state]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Component-State.md
[forms]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Forms-and-Controlled-Components.md
[cond]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Conditional-Rendering.md
[effect]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/The-useEffect-Hook.md
[ref]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/The-useRef-Hook.md
[style]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Styling-React-Components.md
[three]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/The-Three-States-of-Remote-Data.md
[custom]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Custom-Hooks.md
[loop]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/The-Render-Loop-and-Stale-State.md
[lift]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/Extracting-Components-and-Where-the-State-Goes.md
[starter]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/React/React-Starter-Kit.md
[parse]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/Backends-Low-Code-Backends-and-the-Parse-Platform.md
[acl]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/Authorization-and-ACL-in-Parse.md
[rel]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/Relationships-Between-Object-Classes.md
[server]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/Running-Code-Server-Side.md
[eff]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/Efficient-Communication-with-the-Backend.md
[live]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Backend/useEffect-Against-a-Live-Backend.md
[routing]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Routing/Routing-in-React.md
[protect]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Routing/Protecting-Routes.md
[libs]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Tooling/Libraries.md
[git]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Tooling/Collaboration-with-Git-Flow.md
[break]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Tooling/When-Users-Break-Your-App.md
[deploy]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Tooling/Deploying-Cloud-Code-from-the-Command-Line.md
[pages]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Technical/Tooling/Publishing-on-GitHub-Pages.md
[usab]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/Usability-and-Its-Evaluation.md
[lauesen]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/Tasks-Lauesen.md
[h-status]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/usability-examples/1_status.md
[h-match]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/usability-examples/2_match.md
[h-consistency]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/usability-examples/4_consistency.md
[h-errors]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/usability-examples/8_help_users_recover_from_errors.md
[h-prevent]: https://github.com/itu-tid/itu-tid.github.io/blob/main/Lectures/Interaction-Design/usability-examples/9_error_prevention.md
