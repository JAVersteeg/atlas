# Fitness: logging exercises (FitNotes replacement)

The exercise screen follows FitNotes' Track screen (`assets/fitnotes/`) in Atlas's midnight-gold theme.

## Decisions

| Topic | Decision |
|---|---|
| Tabs | Loggen + Geschiedenis; graph later |
| Exercise types | Weight + reps, or time (mm:ss); no distance |
| Prefill | Today's last set, else the first set of the previous session |
| Rest timer | Manual (⏱ in the header) |
| PR | Best weight per rep count; bodyweight: most reps per added weight; time: longest per weight; 🏆 on the row only, no records screen |
| Editing a set | Tap a row → loads into the steppers (gold highlight) → Bijwerken / Verwijderen |
| Last session | Not shown on Loggen |
| Weight step | Per exercise, default 1 kg; numbers can also be typed |
| Navigation | Fitness tab shows a day; "+ Oefening" opens a search picker (recent first, category chips) |
| Session | The calendar day |
| Notes | One note per exercise per day; no per-set comments |
| Bodyweight | Weight collapsed behind "+ gewicht"; bodyweight alone shows no weight, extra as "+10 kg" |
| History | Sessions newest first: sets, trophies, note |
| Exercises | Create from the picker, edit in a sheet |
| Import | FitNotes CSV (2018–2026) in the same build |
| Look | FitNotes layout: SmallHeader labels with a gold underline, large Bitter numbers, raised navy −/+, Opslaan gold fill, Wissen outline |

## Plan

1. **Migration `fitness`** (anon RLS, like habits)
   - `exercises`: name (unique), category, kind (`weight_reps` | `time`), bodyweight flag, weight step (default 1), archived_at.
   - Categories are English keys (abs, back, biceps, chest, legs, shoulders, triceps) with Dutch labels in code (Core, Rug, Biceps, Borst, Benen, Schouders, Triceps).
   - `exercise_sets`: exercise, day, position, nullable weight / reps / seconds; reps or seconds required. Indexed on day and (exercise, day).
   - `exercise_notes`: one note per exercise per day.
   - Update `src/types/database.ts`.
2. **Pure modules with tests** in `src/features/fitness/`
   - `fitnotesImport.ts`: parse the CSV (quoted names with commas, times like `0:02:30`). Any time value → kind `time`; mostly 0 kg → bodyweight; set order within a day follows the CSV order.
   - `records.ts`: PR per rep count; bodyweight: most reps per added weight; time: longest per weight. A trophy marks a set that was a record when lifted, so old trophies stay.
   - `sets.ts`: prefill, Dutch formatting ("10,0 kg", "20 reps", "+10 kg", mm:ss), set numbering.
3. **`scripts/import_fitnotes.ts`**: like the Loop import and safe to re-run; matches exercises by name and upserts sets on (exercise, day, position).
4. **Screens**
   - Fitness tab: one day, browsed with ‹ ›, listing that day's exercises with a set summary.
   - `ExercisePickerScreen`: search, recent first, category chips, "+ Nieuwe oefening" when nothing matches.
   - `ExerciseScreen`: Loggen / Geschiedenis as a segmented control (no new navigation dependency); steppers, Opslaan / Wissen, set list, note field; ⏱ rest timer and ⚙ edit sheet in the header.
   - Geschiedenis: sessions newest first.
   - `ExerciseEditSheet`: name, category, type, bodyweight flag, weight step.
   - Rest timer: 90 s default, −/+ 15 s, vibrates when done; runs only while the app is open.
5. `pnpm check`, then import the real export against the local database.
