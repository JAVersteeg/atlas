-- Mirror of the owner's Google Calendar, filled by the sync-calendar Edge Function (service role)
-- for a window around today. The app only reads it; the colour decides how an event is drawn.
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  calendar_id text not null,
  event_id text not null,
  title text not null default '',
  location text,
  all_day boolean not null,
  -- Timed events.
  starts_at timestamptz,
  ends_at timestamptz,
  -- All-day events; `end_day` is exclusive, as Google sends it.
  start_day date,
  end_day date,
  -- The event's own colour, or its calendar's when it has none.
  color text not null,
  -- Google's eventType: 'default', 'birthday', 'outOfOffice', …
  event_type text not null default 'default',
  synced_at timestamptz not null default now(),
  unique (calendar_id, event_id),
  check (
    (all_day and start_day is not null and end_day is not null)
    or (not all_day and starts_at is not null and ends_at is not null)
  )
);

create index calendar_events_starts_idx on public.calendar_events (starts_at);
create index calendar_events_day_idx on public.calendar_events (start_day);

-- All-day events (birthdays) show as a note on the dashboard until the owner closes it.
create table public.calendar_note_dismissals (
  event_id uuid primary key references public.calendar_events (id) on delete cascade,
  dismissed_at timestamptz not null default now()
);

alter table public.calendar_events enable row level security;
alter table public.calendar_note_dismissals enable row level security;

create policy calendar_events_anon_select on public.calendar_events
  for select to anon using (true);
create policy calendar_note_dismissals_anon_all on public.calendar_note_dismissals
  for all to anon using (true) with check (true);

-- Every five minutes, ask sync-calendar to refresh the window. Internal network only.
select cron.schedule(
  'sync-calendar',
  '*/5 * * * *',
  $$select net.http_post(url := 'http://kong:8000/functions/v1/sync-calendar', timeout_milliseconds := 60000)$$
);
