-- What a planned training holds: sets, distances, a route. Optional, over several lines.
alter table public.planned_trainings
  add column description text check (description is null or length(trim(description)) > 0);
