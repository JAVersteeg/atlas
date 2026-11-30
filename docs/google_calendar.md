# Google Calendar

`sync-calendar` mirrors every visible calendar into `calendar_events` (yesterday to two weeks ahead), every five minutes via pg_cron. It reads with a refresh token; nothing is exposed publicly.

## Setup

1. Google Cloud console: create a project, enable the **Google Calendar API**, configure the OAuth consent screen (External, add yourself as test user) and create an OAuth client of type **Desktop app**.
2. Set the consent screen to **In production**. In Testing, refresh tokens expire after 7 days. The "unverified app" warning on sign-in is expected.
3. Put the client in `supabase/.env.local` (gitignored):
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
4. `pnpm calendar:auth`, open the link, allow read access. The token lands in the same file.
5. Restart the stack (`pnpm db:stop`, `pnpm db:start`) so the Edge Runtime picks up the secrets.

On the mini-PC, set the same three `GOOGLE_*` values in its Supabase environment.

## Colours

The event colour (or the calendar's, without one) decides the kind, by hue: grey = fixed block, green = sport, yellow = Vitesse, anything else = appointment (`src/features/calendar/calendarKind.ts`). All-day events show as closable notes on the dashboard.
