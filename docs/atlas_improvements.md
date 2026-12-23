# Atlas improvements

Collected from the todo "Atlas verbeteringen doorvoeren" (due 2026-12-27). The Todo's section is specified in full; the other sections are the original wishes and still need a short interview before building.

## Todo's (specified)

### 1. Leaving the todo screen saves

Replaces the "niet-opgeslagen wijzigingen" dialog and the Opslaan button.

- Back (header button, hardware back and gesture all take the same path) saves the todo and leaves, for new and existing todos alike. No dialog.
- Remove `UnsavedDialog` and the `usePreventRemove` guard; saving happens in the blocked back action, which is replayed once the save succeeds.
- Remove the Opslaan footer. Delete (trash icon) stays for existing todos.
- Empty title:
  - A pristine new todo (nothing filled in) closes silently and saves nothing.
  - Anything else with an empty title (a new todo with only notes or a date, or an existing todo whose title was cleared) blocks Back and shows "Geef de todo een titel." above the form.
- A failed save also blocks Back and shows the error.

### 2. Scrollable form

- The whole form scrolls, so notes stay readable and reachable with the keyboard open (the caret line scrolls above the keyboard).
- With Opslaan gone there is no fixed footer to manage.

### 3. Reminder: quick days under Eigen tijdstip

In `ReminderDialog`, mode `custom`, add three chips above the Dag row:

- **Vandaag**: sets the reminder day to today.
- **Morgen**: sets it to tomorrow.
- **Op de dag zelf**: sets it to the due date; disabled when the todo has no due date.
- The chip matching the current reminder day shows as selected. The calendar row and the time field stay; the chips only set the day.

### 4. Notes formatting

- In the read view, bullets and numbered lists get a hanging indent (the editor shows each line as typed, with its `- ` marker): the marker aligns with the first text line, about 8px from the text; wrapped lines align under the text, not under the marker; the list is indented about 16px and each nesting level another 16px.
- Sizes (`noteType.ts`):

| Style | Now | New |
| ----- | --- | --- |
| Body  | 16  | 18  |
| `#`   | 20  | 28  |
| `##`  | 18  | 22  |
| `###` | 16  | 20  |

- Headings stay bold.
- `#` gets equal space above and below (12px each; the first line has no space above). `##` and `###` keep today's spacing.

### 5. Privé/Werk switch

- The accent fill slides between Privé and Werk when you tap (segmented-control style). One animated indicator replaces the per-half fill; keep the near-square corners.
- Taps still override the agenda-based automatic choice as they do now.

## Navigation bar (not yet specified)

- Press feedback on the tab buttons runs down below the bar. Make it smaller and clip it at the bottom edge of the bar.
- The feedback should grow from the centre of the button; now it seems to appear from the left, which makes it look skewed.

## Dashboard (not yet specified)

- Navigate to the next day on the dashboard.
- Write the day in full ("Dinsdag 22 december"); show only the week number at the end of the screen.

## Other (not yet specified)

- Trainingen en plannen: make the Sport section a dropdown showing the sport's icon and name. Change the placeholder to "Geef je training een naam...".
- Allow a description on a training.
- The notes page has high priority. Also try to import notes from Notion.
