-- The list picked in the Todo's picker, so the screen opens on it next time; null is "Alles".
alter table public.todo_settings
  add column last_list_id uuid references public.todo_lists (id) on delete set null;
