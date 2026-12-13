-- Mail triage. The sync classifies each new message (`class`; null for mail imported before this
-- existed), flags and pushes unread mail from VIP senders, and suggests one todo per thread.
alter table public.mail_messages
  add column class text check (class in ('personal', 'bulk', 'automated'));

-- Senders whose mail matters, as lower-case addresses. The app adds and removes them.
create table public.mail_vips (
  address text primary key check (address = lower(trim(address)) and length(address) > 0),
  created_at timestamptz not null default now()
);

-- A todo the sync proposes for a message; accepting it creates the todo. One per thread.
create table public.todo_suggestions (
  id uuid primary key default gen_random_uuid(),
  thread_key text not null unique,
  message_id uuid references public.mail_messages (id) on delete set null,
  title text not null,
  sender text not null default '',
  status text not null default 'open' check (status in ('open', 'accepted', 'dismissed')),
  todo_id uuid references public.todos (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index todo_suggestions_open_idx on public.todo_suggestions (created_at desc)
  where status = 'open';

-- When the "mail stopped syncing" push last went out, so one outage sends one push.
create table public.mail_sync_state (
  id boolean primary key default true check (id),
  alerted_at timestamptz
);
insert into public.mail_sync_state (id) values (true);

-- The anon role manages VIPs, resolves suggestions (never creates them) and cannot see the sync state.
alter table public.mail_vips enable row level security;
alter table public.todo_suggestions enable row level security;
alter table public.mail_sync_state enable row level security;

revoke all on public.mail_vips, public.todo_suggestions, public.mail_sync_state
  from anon, authenticated;
grant select, insert, delete on public.mail_vips to anon;
grant select on public.todo_suggestions to anon;
grant update (status, todo_id, resolved_at) on public.todo_suggestions to anon;

create policy mail_vips_anon_all on public.mail_vips
  for all to anon using (true) with check (true);
create policy todo_suggestions_anon_select on public.todo_suggestions
  for select to anon using (true);
create policy todo_suggestions_anon_update on public.todo_suggestions
  for update to anon using (true) with check (true);
