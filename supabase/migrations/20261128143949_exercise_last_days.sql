-- The last day each exercise was trained, for the picker's Recent section and row details.
-- security_invoker: the view reads exercise_sets under the caller's RLS, not the owner's.
create view public.exercise_last_days
with (security_invoker = true) as
select exercise_id, max(day) as last_day
from public.exercise_sets
group by exercise_id;
