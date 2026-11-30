-- Trainings the owner plans in Atlas, optionally linked to the sport event in the calendar.
create table public.planned_trainings (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  sport text not null
    check (sport in ('kracht', 'hardlopen', 'fietsen', 'zwemmen', 'wandelen', 'overig')),
  name text not null check (length(trim(name)) > 0),
  calendar_event_id uuid references public.calendar_events (id) on delete set null,
  created_at timestamptz not null default now()
);

create index planned_trainings_day_idx on public.planned_trainings (day);

alter table public.planned_trainings enable row level security;

create policy planned_trainings_anon_all on public.planned_trainings
  for all to anon using (true) with check (true);
