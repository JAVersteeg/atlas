// Serves the mail sync inside the mail-sync container, on port 8000. Not published outside the
// Docker network; the `sync-mail` Edge function is the only caller and proves itself with a secret.
import { handleSync } from './syncMail.ts';

const secret = Deno.env.get('MAIL_SYNC_SECRET');
if (!secret) throw new Error('MAIL_SYNC_SECRET is not set');

Deno.serve({ port: 8000 }, (request) => {
  if (request.headers.get('x-sync-secret') !== secret) {
    return Response.json({ error: 'forbidden' }, { status: 403 });
  }
  return handleSync(request);
});
