// Forwards to the mail-sync container, which does the work: downloading messages stalls in the
// Edge Runtime, whose Deno 2.1.4 is too old. pg_cron and the app keep calling this function.
const WORKER_URL = Deno.env.get('MAIL_SYNC_URL') ?? 'http://mail-sync:8000';
const SECRET = Deno.env.get('MAIL_SYNC_SECRET') ?? '';
// A full run stops after 45 s; the platform cuts a request off at 150 s.
const TIMEOUT_MS = 120_000;

Deno.serve(async (request) => {
  try {
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sync-secret': SECRET },
      body: await request.text(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { 'content-type': 'application/json' },
    });
  } catch (e) {
    return Response.json(
      { error: `mail-sync is unreachable: ${e instanceof Error ? e.message : String(e)}` },
      { status: 502 },
    );
  }
});
