-- Numeric habits (weight, distance, reps) keep a value per check-in; yes/no habits leave it null.
alter table public.habits
  add column kind text not null default 'yes_no' check (kind in ('yes_no', 'numeric')),
  add column unit text;

alter table public.habit_checkins
  add column value numeric;
