-- Todos in lists, with an optional reminder; the phones that receive the reminders.
-- Done is `completed_at is not null`, not a status.
create table public.todo_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.todos (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.todo_lists (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  notes text,
  due_date date,
  remind_at timestamptz,
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger todos_touch_updated_at before update on public.todos
  for each row execute function public.touch_updated_at();

create index todos_list_idx on public.todos (list_id, position);
create index todos_due_idx on public.todos (due_date) where completed_at is null;
create index todos_remind_idx on public.todos (remind_at)
  where completed_at is null and remind_at is not null;

-- One Expo push token per installed app; the reminder function reads them.
create table public.push_devices (
  expo_token text primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

insert into public.todo_lists (name, position) values ('Algemeen', 0);

-- Single user, reachable only over Tailscale: the anon role gets full access.
alter table public.todo_lists enable row level security;
alter table public.todos enable row level security;
alter table public.push_devices enable row level security;

create policy todo_lists_anon_all on public.todo_lists
  for all to anon using (true) with check (true);
create policy todos_anon_all on public.todos
  for all to anon using (true) with check (true);
create policy push_devices_anon_all on public.push_devices
  for all to anon using (true) with check (true);
