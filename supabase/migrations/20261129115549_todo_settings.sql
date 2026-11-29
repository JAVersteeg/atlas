-- One row of todo settings. "Alles" is no list of its own, so whether it is a favourite lives here.
create table public.todo_settings (
  id boolean primary key default true check (id),
  all_is_favorite boolean not null default false
);

insert into public.todo_settings (id) values (true);

-- Single user, reachable only over Tailscale: the anon role gets full access.
alter table public.todo_settings enable row level security;
create policy todo_settings_anon_all on public.todo_settings
  for all to anon using (true) with check (true);
