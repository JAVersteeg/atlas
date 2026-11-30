-- Folders the owner left out of the app's folder menu. They keep syncing; only `hidden` is
-- editable from the app, nothing else about a folder is.
alter table public.mail_folders add column hidden boolean not null default false;

revoke update on public.mail_folders from anon;
grant update (hidden) on public.mail_folders to anon;
create policy mail_folders_anon_update on public.mail_folders
  for update to anon using (true) with check (true);
