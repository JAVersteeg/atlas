-- Notes: a title and a markdown body. Without a context a note is neither work nor private.
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  body text not null default '',
  is_favorite boolean not null default false,
  context text check (context in ('private', 'work')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The list is sorted by last edit; marking a note as a favourite is not one.
create trigger notes_touch_updated_at before update on public.notes
  for each row
  when ((old.title, old.body, old.context) is distinct from (new.title, new.body, new.context))
  execute function public.touch_updated_at();

-- Single user, reachable only over Tailscale: the anon role gets full access.
alter table public.notes enable row level security;

create policy notes_anon_all on public.notes
  for all to anon using (true) with check (true);
