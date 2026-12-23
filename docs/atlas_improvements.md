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
- The markdown framework (`markdown.ts`, `MarkdownView`, the editor) gains checkboxes: a `- [ ]` / `- [x]` line is a task item, shown as a checkbox in the read view. In the editor, typing `[]` and then a space at the start of a line turns it into `- [ ] `. This applies to todo notes as well. Tapping a checkbox in the read view toggles it and saves the change to the note.
- Not in the first release: search, pinning, folders, tags.
- Optional Privé/Werk context on a note (the Notion import fills it).
- Migration and `database.ts` update.

## Notion notes import

- Source: the Markdown & CSV export in `assets/exports/notion/notes/` (gitignored). A script like `scripts/import_notion_todos.ts` reads it. Idempotent via title + created date.
- The export is flat: 155 `.md` files next to 16 CSVs, no subfolders, so there is no "Parent / Child" naming to do. Each file starts with `# Title`, then `Key: value` property lines (`Date`, `Type`, `Status`, `Work/Private`, ...), then the body.
- Only pages that are rows of `Notes Database ..._all.csv` (96 rows) are notes: 94 match by title (`Uitjes` has a leading space in the CSV). The other `.md` files belong to the Movies, Series, Running Shoes and Smoothie databases and are skipped, as are the empty-title row and the untitled stray pages (`New Note`, `Untitled`, `Full Mobility Checklist`).
- Created Date and Last Modified come from the CSV and become the note's timestamps.
- Strip the property lines from the body. Type and Tag are dropped. Archived notes are imported like the rest. Status and Date are dropped. Work/Private is kept as the note's Privé/Werk context, like on todos (65 notes have none).
- Atlas's markdown supports headings 1-3, bullets, numbered lists (3 levels), bold, italic and links, plus the checkboxes added under Notes page. The converter handles what Notion adds:
  - `- [ ]` / `- [x]` task items (25 notes): kept as they are and shown as checkboxes.
  - `<aside>` callouts and `<img>` icons (4 notes): drop the tags and icons, keep the text.
  - Tables (5 notes), a code fence (1), a quote (1), `####` headings (3): flatten to paragraphs/bullets or `###`.
  - Images and attachments (5 PNGs, 1 JPG, 1 PDF, referenced from 5 notes): dropped and counted in the script output.
  - Links to other Notion pages (2 notes): reduced to their label.
  - 10 notes are empty (title and properties only); import them anyway.
