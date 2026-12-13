# Web todos: `jversteeg.com/atlas` with a password login

A small web page to read and write todos from any browser, and the first step towards reaching Atlas over the public internet. Status: specified, ready to build.

## Decisions

| Topic | Decision |
|---|---|
| Page | Client-side page `/atlas/` in `personal-website` (static Next export on Vimexx, no server code) |
| Data | Atlas Supabase on the mini-PC; `todo_lists` and `todos` only |
| Login | Supabase Auth (GoTrue), one user, email + password, signups off |
| Public surface (stage 1) | Tailscale Funnel exposes `/auth/v1` and the Edge Function `todos-web`; `/rest/v1` stays tailnet-only |
| Why not REST yet | Every table still has an anon-open RLS policy and the anon key is public in any web bundle |
| Authorisation | New `authenticated` RLS policies on `todo_lists` and `todos`; anon policies untouched, so the phone app is unchanged |
| API | `todos-web` acts with the caller's JWT (RLS enforced), never the service-role key |
| Stage 2 (later) | App gets the same login, anon policies are dropped everywhere, `/rest/v1` is exposed, `todos-web` is deleted |
| Session | 30 days (rotating refresh tokens), no two-factor |
| Production | Same Supabase CLI stack as local; auth settings live in `supabase/config.toml` |
| Staging | Stage 1 first, with a throwaway `todos-web` |
| Unread dot | Only the phone sets `opened_at`; the web page never touches it |
| Concurrent edits | Last write wins, no `updated_at` check |
| Lost password | Reset by admin API on the mini-PC; no email reset |
| Offline server | When login or a request cannot reach Atlas, show a Dutch "Atlas is offline" message (not a generic error) |
| Copy | Dutch |

## Scope of the page (v1)

- Login form (email, wachtwoord), logout, session survives reload.
- Lists as tabs or a picker, plus "Alles"; open todos first, completed ones behind a toggle.
- Add (title, list, optional due date), edit title / notes / due date / list, complete and reopen, delete.
- Notes shown and edited as plain markdown text; no rich editor.
- Reminders: set, change and clear `remind_at` (date + time in the browser's timezone, stored as UTC); the existing `send-reminders` function pushes to the phone.
- Not in v1: list management, favourites, drag ordering, offline, realtime.
- Refreshes on tab focus; no polling.

## Architecture

```
browser (jversteeg.com/atlas)
  ├─ supabase-js signInWithPassword ──► Funnel ► GoTrue /auth/v1
  └─ fetch + Bearer JWT ──────────────► Funnel ► Edge Function todos-web ► Postgres (RLS: authenticated)
```

- **personal-website**: `src/app/atlas/page.tsx` is a thin shell; logic in `src/features/atlas/` (`components/`, `hooks/`, `lib/`). A second Supabase client with its own `storageKey`, because `src/lib/supabase.ts` points at the guestbook project. Env: `NEXT_PUBLIC_ATLAS_URL`, `NEXT_PUBLIC_ATLAS_ANON_KEY` (the anon key is public by design). `noindex` meta, `Disallow: /atlas/` in robots, not in the sitemap, no third-party scripts, strict CSP.
- **Atlas migration** (`pnpm db:new web_todos_auth`): `authenticated` policies `for all using (true) with check (true)` on `todo_lists` and `todos` only; not on `push_devices`, mail or calendar. Single user, so `true` is enough while signups are off.
- **`todos-web`** (`supabase/functions/todos-web`): `verify_jwt = true` is not enough, because the public anon key is also a valid JWT. The function resolves the user from the token (`auth.getUser`) and rejects anything without a user. One `POST` with `{ action, ... }`:
  - `lists`: all lists with their open-todo counts
  - `todos`: `{ listId?, includeDone? }`
  - `add`, `update` (incl. `remindAt`), `complete` (clears `remind_at`, as the app does), `reopen`, `delete`
  - Validation in a pure module: title 1–500 chars, notes ≤ 20 000, `yyyy-MM-dd` due dates, uuid ids. Unknown fields are ignored, not passed through.
  - CORS: only `https://jversteeg.com` (and `http://localhost:3000` in dev). Errors are JSON with a Dutch `message`.
- **Auth config** (mini-PC): signups disabled, email confirmation and magic link off (no SMTP), JWT expiry 1 h, refresh tokens rotate and the session lasts 30 days, rate limits on `/token`. User created by `scripts/create_web_user.ts` (admin API, password prompted, never stored in the repo).
- **Funnel**: path-restricted mounts for `/auth/v1` and `/functions/v1/todos-web` only. Check that `/rest/v1`, `/storage`, `/realtime` and Studio return nothing from outside.

## Plan

1. Migration `web_todos_auth` and `src/types/database.ts` unchanged (no table change).
2. `supabase/functions/todos-web` with the pure validation module and tests.
3. `scripts/create_web_user.ts`; auth config and Funnel paths documented in `docs/running_on_android.md`-style notes on the mini-PC (one short section here, not a new doc).
4. `/atlas` page in `personal-website` (login, list, add/edit/complete/delete).
5. Update `CLAUDE.md`: "No login" becomes "tailnet-only until stage 2; the web page is the one public exception".
6. Verify from a phone on mobile data (not on Tailscale): login works, todos round-trip, anon-key calls to `/rest/v1` and signup are refused.

## Risks

- A leaked password exposes todos only (not mail, calendar or fitness), because the function and policies cover two tables.
- Funnel path rules are easy to get wrong; step 6 is the check.
- The anon key sits in the public bundle: harmless only as long as `/rest/v1` is not public.
- The mini-PC is a single point of failure: when it is off, the page loads but cannot log in.
