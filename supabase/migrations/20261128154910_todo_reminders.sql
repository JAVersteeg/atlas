-- Every minute, ask the send-reminders Edge Function to push the reminders that came due.
-- The call stays on the internal Docker network, so the function needs no public route.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'send-reminders',
  '* * * * *',
  $$select net.http_post(url := 'http://kong:8000/functions/v1/send-reminders')$$
);
