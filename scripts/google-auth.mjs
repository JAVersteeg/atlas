// One-off Google sign-in for sync-calendar: opens Google's consent page, catches the answer on a
// loopback port and stores the refresh token in supabase/.env.local. Needs GOOGLE_CLIENT_ID and
// GOOGLE_CLIENT_SECRET (a "Desktop app" OAuth client) in that file first.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const ENV_FILE = new URL('../supabase/.env.local', import.meta.url);
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';

const env = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '';
const read = (key) => env.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1]?.trim();
const clientId = read('GOOGLE_CLIENT_ID');
const clientSecret = read('GOOGLE_CLIENT_SECRET');
if (!clientId || !clientSecret) {
  console.error('Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in supabase/.env.local first.');
  process.exit(1);
}

const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(16).toString('hex');

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (url.searchParams.get('state') !== state) {
    response.writeHead(400).end('Unexpected request.');
    return;
  }
  const code = url.searchParams.get('code');
  if (!code) {
    response.writeHead(400).end(`Google said: ${url.searchParams.get('error') ?? 'no code'}`);
    server.close();
    process.exitCode = 1;
    return;
  }
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      code_verifier: verifier,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
    }),
  });
  const body = await tokenResponse.json();
  if (!tokenResponse.ok || !body.refresh_token) {
    response.writeHead(500).end('No refresh token received; see the terminal.');
    console.error('Token exchange failed:', body.error ?? tokenResponse.status);
    server.close();
    process.exitCode = 1;
    return;
  }
  const line = `GOOGLE_REFRESH_TOKEN=${body.refresh_token}`;
  const next = /^GOOGLE_REFRESH_TOKEN=.*$/m.test(env)
    ? env.replace(/^GOOGLE_REFRESH_TOKEN=.*$/m, line)
    : `${env.trimEnd()}\n${line}\n`;
  writeFileSync(ENV_FILE, next);
  response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  response.end('Atlas is connected to Google Calendar. You can close this tab.');
  console.log(
    'Stored the refresh token in supabase/.env.local. Restart the stack: pnpm db:stop && pnpm db:start',
  );
  server.close();
});

function redirectUri() {
  const address = server.address();
  return `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
}

server.listen(0, '127.0.0.1', () => {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  console.log(`Open this link and allow read access to your calendar:\n\n${url}\n`);
});
