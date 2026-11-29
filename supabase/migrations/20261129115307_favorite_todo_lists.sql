-- Favourite lists are the ones the Todo's screen shows in its list picker; the rest fold away.
alter table public.todo_lists add column is_favorite boolean not null default false;

-- Existing lists keep showing, so nothing disappears from the picker.
update public.todo_lists set is_favorite = true;
