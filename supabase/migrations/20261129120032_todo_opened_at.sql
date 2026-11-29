-- When a todo was first opened; null means unread (shown with a dot).
alter table public.todos add column opened_at timestamptz;

-- Todos that exist now count as seen.
update public.todos set opened_at = now();
