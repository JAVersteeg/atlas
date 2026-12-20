# Mail

Atlas mirrors the owner's Vimexx IMAP mailbox into Postgres, triages new mail and shows it in the app. Deploy and restart notes are in `mini_pc_deploy.md`.

## Todos

In priority order. Size: S under a day, M a few days, L a week or more.

1. **Compose, reply, forward** (L). Atlas cannot send, so another mail app is still needed to answer. This is what keeps the old client installed. Needs SMTP and a drafts story.
2. **HTML rendering** (M). The viewer shows plain text only (`htmlToText`), so HTML-only mail loses layout and links, and there is no WebView. Plan: sanitized HTML in a WebView, remote images off, links opened outside the WebView.
3. **Attachments** (M). The message screen only says "Bevat bijlagen, die Atlas niet toont." Fetch from IMAP on demand, not into the database.
4. **Search** (M). Full-text search over the mirrored `body_text` and subjects in Postgres.
5. **Keyword and "always ignore" rules** (S). A `mail_rules` table to mute or boost senders and subjects without a model.
6. **Learn VIPs from taps** (S). Suggest a VIP after repeated opens or flags from one sender; never add one silently.
7. **Haiku todo extraction** (L). Turns mail into todos, automatically when certain and by hand from an opened mail. Details below. Needs the `ANTHROPIC_API_KEY` secret on the mini-PC.
8. **Junk and Trash sync** (S, a decision). Both folders are skipped on purpose (`SKIPPED_FOLDERS`); decide whether that stays.

### Haiku todo extraction

Haiku 5.5 reads a message and answers in a fixed JSON schema (no tools): `is_todo`, `confidence`, a proposed `title` and `notes` (a short summary and the ask).

**Automatic, at sync**
- Judges new personal mail in Postvak IN from any sender. Bulk and automated mail is skipped by header, so it costs nothing. Backfilled mail is never judged.
- Skips a message that is already read, is flagged `\Answered`, or whose thread already has a todo or suggestion. That includes a todo you deleted and a suggestion you dismissed, so nothing comes back.
- Three outcomes. At or above the confidence threshold the todo is created in a fixed list (working name "Mail"). Below it, but still judged a todo, it becomes a `todo_suggestions` row, as VIP mail does today. Otherwise nothing happens.
- An auto-created todo is marked as such and links to its mail through a new `todos.source_message_id`; the notes hold Haiku's summary. A badge and the link back make a wrong one easy to spot and delete.
- The VIP path (flag, push, suggestion) stays as it is.

**Manual, from an opened mail**
- A "Maak todo" action on the message screen. One Haiku call on tap, with a loading state, then the todo edit screen opens prefilled with the proposed title and notes. You change what you want and save; nothing is created before that.
- The saved todo links to the mail the same way.

**Limits**
- A daily call cap. At the cap, mail is left unjudged.
- A deny-list of senders and folders whose mail is never sent to the API.
- Before the first paid run: a count of the mail that would be judged and a token and cost estimate, shown to you before anything is switched on.

**Still to decide**
- The confidence threshold, the daily cap number, the deny-list contents and the name of the fixed list.

Operations:

- Show backfill progress (`mail_folders.backfill_before_uid`, 0 is done); today only the database says.
- Show `mail_folders.last_error` in the app; it is stored but not read anywhere in `src/`.
- The only alert for a broken sync is the push after 24 hours without a synced folder. Decide if that is soon enough.

## Current implementation

- **Sync**: `pg_cron` calls the `sync-mail` Edge Function every minute. It only forwards to the `mail-sync` container (`supabase/functions/_worker/`), because IMAP downloads stall in the Edge Runtime. Per folder: new mail first, then a resumable newest-first backfill, then a reconcile every 10 minutes for flags and deletions made elsewhere. Pull-to-refresh sends `{ mode: "new" }`, a 20 s run without backfill. `mail_sync_state.locked_until` stops two runs overlapping; a crashed run's lock expires.
- **Tables**: `mail_folders` (cursors, `hidden`, `last_error`), `mail_messages` (full bodies, headers, `thread_key`, `class`), `mail_vips`, `todo_suggestions` (one per thread), `mail_sync_state`. The app reads mail; only the service role writes it.
- **Triage** (`_shared/mailTriage.ts`, pure and tested): new Postvak IN mail gets a `class` of bulk, automated or personal from its headers. Unread personal mail from a VIP is flagged `\Flagged` on the server, pushed in one batch and suggested as a todo. Imported (backfilled) mail is never triaged.
- **Actions**: the `mail-action` Edge Function applies archive, delete, move, flag, star and read changes to the real mailbox, so Atlas is not a read-only mirror.
- **Push**: `_shared/push.ts`, shared with todo reminders. Tapping a push opens the mail or todo.
- **Secrets**: `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASSWORD` and `MAIL_SYNC_SECRET` live in the mini-PC stack's `.env`, never in the repo. Full message bodies are stored in the database.
