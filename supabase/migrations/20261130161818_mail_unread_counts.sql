-- Unread messages per folder, for the folder menu. Folders without unread mail have no row.
create view public.mail_unread_counts as
select folder_id, count(*)::int as unread
from public.mail_messages
where not (flags @> array[E'\\Seen'])
group by folder_id;

grant select on public.mail_unread_counts to anon;
