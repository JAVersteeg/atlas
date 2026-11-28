-- A habit's category is a plain label; habits sharing a label are grouped, none means "Unassigned".
alter table public.habits
  add column category text check (category is null or length(trim(category)) > 0);
