-- Mirror of the IMAP mailbox, filled by the sync-mail Edge Function (service role). The app only
-- reads it. Each folder keeps a cursor: `last_uid` for new mail, `backfill_before_uid` for the
-- newest-first backfill (null = not started, 0 = done).
create table public.mail_folders (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  special_use text,
  sync_enabled boolean not null default true,
  uidvalidity bigint,
  last_uid bigint not null default 0,
  backfill_before_uid bigint,
  reconciled_at timestamptz,
  synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create table public.mail_messages (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.mail_folders (id) on delete cascade,
  uid bigint not null,
  message_id text,
  thread_key text not null,
  subject text not null default '',
  from_name text,
  from_address text,
  to_addrs jsonb not null default '[]',
  cc_addrs jsonb not null default '[]',
  sent_at timestamptz not null,
  flags text[] not null default '{}',
  snippet text not null default '',
  body_text text,
  body_html text,
  has_attachments boolean not null default false,
  size integer not null default 0,
  headers jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (folder_id, uid)
);

create index mail_messages_folder_idx on public.mail_messages (folder_id, sent_at desc);
create index mail_messages_thread_idx on public.mail_messages (thread_key);

-- Reads only: the anon role can see mail, never change it; the sync runs as service role.
alter table public.mail_folders enable row level security;
alter table public.mail_messages enable row level security;

create policy mail_folders_anon_select on public.mail_folders
  for select to anon using (true);
create policy mail_messages_anon_select on public.mail_messages
  for select to anon using (true);

-- Every minute, ask the sync-mail Edge Function to pull new and older mail. Internal network only.
select cron.schedule(
  'sync-mail',
  '* * * * *',
  $$select net.http_post(url := 'http://kong:8000/functions/v1/sync-mail', timeout_milliseconds := 120000)$$
);
