# Deploying to the mini-PC

The mini-PC runs the self-hosted Supabase stack (Docker Compose). The dev app and the phone use its database, so a migration or function change there is live.

## Database

`supabase db push --db-url "$MINIPC_DB_URL?sslmode=disable"` (URL in `.env.local`). Preview with `--dry-run`. The server does not accept TLS.

## Edge Functions

Copy `supabase/functions/*` into the stack's `volumes/functions` folder (for example with `scp -r`); every request boots the function fresh, so no restart is needed. Secrets reach the functions through the `functions` service in the stack's `docker-compose.yml`, with their values in its `.env`: `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `MAIL_SYNC_SECRET`. Stack updates (`update.sh`) can overwrite `docker-compose.yml`: re-add those lines and the `mail-sync` service.

## Mail sync worker

IMAP downloads stall in the Edge Runtime (its Deno is 2.1.4, even in the newest image). The sync therefore runs as the `mail-sync` compose service on `denoland/deno` (pinned), serving `volumes/functions/_worker/server.ts` on the internal network only. The `sync-mail` Edge function just forwards to it, with the shared secret `MAIL_SYNC_SECRET`. After changing `_worker/` or `_shared/`, run `docker compose restart mail-sync`.

Over SSH, `docker pull` fails on the Windows credential helper: pass `docker --config <dir>` with a config of `{"auths":{"x.invalid":{}}}`.
