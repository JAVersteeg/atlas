# Atlas improvements

Collected from the todo "Atlas verbeteringen doorvoeren" (due 2026-12-27). Everything listed here is still to build. The todo-screen items (save on back, scrollable form, reminder day chips, notes formatting, Privé/Werk slider) are done and were removed.

Build order: small fixes first (navigation bar, training, dashboard), notes last.

## Navigation bar

- Press feedback is a small circular ripple (radius about 28) centred on the button, clipped at the bar's bottom edge. It no longer starts from the left or runs below the bar.

## Dashboard

- The "taken / te laat" row is replaced by a day switcher: `‹ [day label] ›`. The counts are dropped.
- `›` goes one day forward, up to 14 days ahead (the 15 loaded calendar days). `‹` goes one day back, never before today. Tapping the label jumps to today. Swiping left/right does the same as the arrows.
- The label reads "Vandaag", "Morgen", or the weekday after that.
- The header shows the selected day in full ("Dinsdag 22 december"); the week number ("Week 52") sits at the end of the same row.
- On another day the DayScale and the agenda show that day (the agenda title follows the label, no "now" marker). The mail and next-training footer stay as they are.

## Trainingen en plannen

- The Sport section becomes a field showing the sport's icon and name; tapping it opens a `Dialog` list with icon and name per sport, the selected one marked.
- The Naam placeholder becomes "Geef je training een naam...".
- A button right of the Naam input toggles an optional multiline description field under it.
- Tapping a planned training loads it into the same form (day, sport, name, description, agenda link). The submit button becomes "Training opslaan" with an "Annuleren" action next to it. The description shows under the name in the planned list (2 lines).
- Migration adding `description` to `planned_trainings`; update `src/types/database.ts`.

## Notes page

High priority. Standalone notes, separate from the notes inside todos.

- Entry under Meer. Title plus markdown body, rendered and edited like todo notes (`MarkdownView`, `noteType.ts`). Sorted by last edited.
- A favourites section above the rest (a flag on the note). Delete asks through a custom `Dialog`.
- Back saves like the todo screen: a pristine new note closes silently; an empty title with content, or a failed save, blocks Back with a message. Delete is a trash icon for existing notes.
- Not in the first release: search, pinning, folders, tags.
- Migration and `database.ts` update.

## Notion notes import

- Source: the Notes Database export in `assets/exports/notion/notes/` (gitignored). A script like `scripts/import_notion_todos.ts` reads it. Idempotent via title + path + created date.
- The current export holds only the database properties: two identical CSVs of 96 rows (95 notes and one empty title, no duplicate titles) with the columns `Note`, `Created Date`, `Date`, `Last Modified`, `Status`, `Tag`, `Type` and `Work/Private`. There are no page bodies, so importing it would give empty notes.
- Needed: re-export the Notes Database (or its parent page) from Notion as Markdown & CSV, with Include subpages on and Export type Everything. That gives one `.md` per note.
- Nested pages are flattened into separate notes titled "Parent / Child". Images and attachments are dropped and counted in the script output.
- Created Date and Last Modified become the note's timestamps.
- Open: what to do with the Notion properties (Type, Status including Archived, Tag, Work/Private). Proposal: drop Type and Tag, skip the empty-title row, and decide on Archived and Work/Private.
