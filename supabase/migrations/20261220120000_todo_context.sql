-- Work or private is a property of the todo, not of the list it sits in. Todos on a list named
-- "Werk" were work before this column existed.
alter table public.todos
  add column context text not null default 'private' check (context in ('private', 'work'));

update public.todos t
set context = 'work'
from public.todo_lists l
where t.list_id = l.id and l.name = 'Werk';
