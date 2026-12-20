-- One mail sync at a time: the cron run and a pull-to-refresh in the app must not both fetch the
-- same new mail (they would push for it twice). A run takes the lock until this time, and a
-- crashed run's lock simply expires.
alter table public.mail_sync_state add column locked_until timestamptz;
