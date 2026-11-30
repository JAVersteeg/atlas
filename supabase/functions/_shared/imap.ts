// The IMAP login shared by the mail functions; the credentials come from the function's secrets.
import { ImapFlow } from 'npm:imapflow@1';

export function createImapClient(): ImapFlow {
  const client = new ImapFlow({
    host: Deno.env.get('EMAIL_HOST')!,
    port: 993,
    secure: true,
    auth: { user: Deno.env.get('EMAIL_USER')!, pass: Deno.env.get('EMAIL_PASSWORD')! },
    logger: false,
  });
  // A dropped connection surfaces as a failed command; the event itself would crash the function.
  client.on('error', () => {});
  return client;
}
