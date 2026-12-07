import ChevronRight from "@mui/icons-material/ChevronRight";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import FlagOutlined from "@mui/icons-material/FlagOutlined";
import PeopleOutlined from "@mui/icons-material/PeopleOutlined";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useId } from "react";
import { URGENT_WITHIN_HOURS, spanLabel } from "../../services/planning/myDay.js";
import { scheme, stateLayer, withOpacity } from "../../theme/m3";
import People from "../assignments/People.jsx";
import DialogSectionHeading from "../shared/DialogSectionHeading.jsx";
import Hint from "../shared/Hint.jsx";
import SwitchRow from "../shared/SwitchRow.jsx";
import EventWhenFields from "./EventWhenFields.jsx";
import TaskWhenFields from "./TaskWhenFields.jsx";
import { withRole } from "../../utilities/itemForm.js";

/**
 * The item dialog's main view. `form` is from useItemForm; Delete shows only when changing an item
 * and given `onDelete`. The People row calls `onOpenPeople()`, and `peopleRowRef` lets the dialog
 * move the focus back to it.
 */
export default function ItemForm({ form, item, members, onDelete, onOpenPeople, peopleRowRef }) {
  const whenId = useId();
  const importantId = useId();
  const {
    kind, changeKind, title, setTitle, isTask, keptTimes, important, setImportant, visibility, setVisibility,
    canChangePrivacy, roles, saving, error,
  } = form;

  // An event that runs over more than one day only shows its times, and keeps them (see fitsItemForm).
  let whenFields;
  if (keptTimes) {
    whenFields = (
      <Stack sx={{ gap: 0.5 }}>
        <Typography variant="bodyLarge">{spanLabel(keptTimes)}</Typography>
        <Hint>These times run over more than one day, so they can't be changed here.</Hint>
      </Stack>
    );
  } else if (isTask) {
    whenFields = <TaskWhenFields fields={form.task} disabled={saving} />;
  } else {
    whenFields = <EventWhenFields fields={form.event} disabled={saving} />;
  }

  return (
    <Stack sx={{ gap: 2.5 }}>
      {error && (
        <Typography role="alert" variant="bodyMedium" sx={{ color: "error.main" }}>
          {error}
        </Typography>
      )}

      {/* A task can't become an event, so only when adding. */}
      {!item && (
        <ToggleButtonGroup
          exclusive
          fullWidth
          aria-label="Task or event"
          value={kind}
          onChange={(_, value) => changeKind(value)}
          disabled={saving}
        >
          <ToggleButton value="task">Task</ToggleButton>
          <ToggleButton value="event">Event</ToggleButton>
        </ToggleButtonGroup>
      )}

      <TextField
        label="Title"
        placeholder="What needs to happen?"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        disabled={saving}
        required
        fullWidth
        // Adding starts with typing the title. Editing, the keyboard would cover the form.
        // In development only, a tap on + ends on the dialog instead: StrictMode re-runs MUI's focus
        // trap, which sends the focus back to + and then to the dialog. The built app keeps it here.
        autoFocus={!item}
        slotProps={{ inputLabel: { shrink: true } }}
      />

      <Stack component="section" aria-labelledby={whenId} sx={{ gap: 1.5 }}>
        <DialogSectionHeading id={whenId}>When</DialogSectionHeading>
        {whenFields}
      </Stack>

      {isTask && (
        <Card component="section" aria-labelledby={importantId} variant="outlined" sx={{ px: 2, py: 1 }}>
          <SwitchRow
            label={
              <Stack id={importantId} component="span" direction="row" sx={{ gap: 1, alignItems: "center" }}>
                <FlagOutlined aria-hidden="true" fontSize="small" />
                Mark as important
              </Stack>
            }
            checked={important}
            onChange={setImportant}
            disabled={saving}
          />
          <Hint sx={{ pb: 1 }}>
            Important tasks are always under Urgent on My Day. Others move there by themselves when
            their deadline is less than {URGENT_WITHIN_HOURS} hours away.
          </Hint>
        </Card>
      )}

      <Stack sx={{ gap: 0.5 }}>
        <SwitchRow
          label="Private — only you can see the details"
          checked={visibility === "onlyMe"}
          onChange={(checked) => setVisibility(checked ? "onlyMe" : "everyone")}
          disabled={saving || !canChangePrivacy}
        />
        <Hint>
          {canChangePrivacy
            ? "Your family will see who's busy, but not what it is."
            : "Only the creator can change privacy."}
        </Hint>
      </Stack>

      <ButtonBase
        ref={peopleRowRef}
        onClick={onOpenPeople}
        disabled={saving}
        sx={{
          gap: 1.5, minHeight: 64, py: 1, px: 1, mx: -1, justifyContent: "flex-start", textAlign: "left",
          borderTop: 1, borderBottom: 1, borderColor: "divider",
          "@media (hover: hover)": {
            "&:hover": { bgcolor: withOpacity(scheme("on-surface"), stateLayer.hover) },
          },
          "&.Mui-focusVisible": { outline: `3px solid ${scheme("secondary")}`, outlineOffset: -3 },
        }}
      >
        <PeopleOutlined aria-hidden="true" />
        <Stack sx={{ flex: 1, minWidth: 0, gap: 0.5 }}>
          <Typography variant="titleSmall" component="span">
            People
          </Typography>
          <People
            responsible={withRole(members, roles, "responsible")}
            attending={withRole(members, roles, "attending")}
          />
        </Stack>
        <ChevronRight aria-hidden="true" sx={{ color: "text.secondary" }} />
      </ButtonBase>

      {item && onDelete && (
        <Button
          color="error"
          startIcon={<DeleteOutlined />}
          onClick={onDelete}
          disabled={saving}
          sx={{ alignSelf: "flex-start" }}
        >
          Delete {kind}
        </Button>
      )}
    </Stack>
  );
}
