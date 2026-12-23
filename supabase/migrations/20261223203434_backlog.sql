-- The backlog is one page of free markdown text, so one row.
create table public.backlog (
  id boolean primary key default true check (id),
  body text not null default ''
);

insert into public.backlog (id) values (true);

-- Single user, reachable only over Tailscale: the anon role gets full access.
alter table public.backlog enable row level security;

create policy backlog_anon_all on public.backlog
  for all to anon using (true) with check (true);
