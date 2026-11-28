-- Gym logging (replaces FitNotes): exercises, their sets per day, and one note per exercise per day.
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  category text not null
    check (category in ('abs', 'back', 'biceps', 'chest', 'legs', 'shoulders', 'triceps')),
  kind text not null default 'weight_reps' check (kind in ('weight_reps', 'time')),
  -- Bodyweight exercises log only the added weight; 0 means bodyweight alone.
  bodyweight boolean not null default false,
  weight_step numeric(5, 2) not null default 1 check (weight_step > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  day date not null,
  -- Order within the day; gaps are fine after a delete, the set number is derived.
  position integer not null check (position > 0),
  weight_kg numeric(6, 2) not null default 0 check (weight_kg >= 0),
  reps integer check (reps > 0),
  seconds integer check (seconds > 0),
  created_at timestamptz not null default now(),
  check (reps is not null or seconds is not null),
  unique (exercise_id, day, position)
);

-- The day view reads every set of one day.
create index exercise_sets_day_idx on public.exercise_sets (day);

create table public.exercise_notes (
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  day date not null,
  note text not null check (length(trim(note)) > 0),
  created_at timestamptz not null default now(),
  primary key (exercise_id, day)
);

-- Single user, reachable only over Tailscale: the anon role gets full access.
alter table public.exercises enable row level security;
alter table public.exercise_sets enable row level security;
alter table public.exercise_notes enable row level security;

create policy exercises_anon_all on public.exercises
  for all to anon using (true) with check (true);
create policy exercise_sets_anon_all on public.exercise_sets
  for all to anon using (true) with check (true);
create policy exercise_notes_anon_all on public.exercise_notes
  for all to anon using (true) with check (true);
