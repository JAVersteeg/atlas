// Mirrors the owner's Google Calendar into calendar_events for a window around today. pg_cron
// calls this every five minutes over the internal network. Each run re-reads the whole window of
// every visible calendar, upserts what it finds and deletes that calendar's rows it no longer saw.
import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const API = 'https://www.googleapis.com/calendar/v3';
const PAST_DAYS = 1;
const FUTURE_DAYS = 15;

interface CalendarListEntry {
  id: string;
  backgroundColor?: string;
  selected?: boolean;
  hidden?: boolean;
}

interface GoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  location?: string;
  colorId?: string;
  eventType?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
}

Deno.serve(async () => {
  try {
    const token = await accessToken();
    const runStart = new Date().toISOString();
    const [calendars, eventColours] = await Promise.all([listCalendars(token), colours(token)]);
    const errors: string[] = [];

    for (const calendar of calendars) {
      try {
        await syncCalendar(token, calendar, eventColours, runStart);
      } catch (e) {
        errors.push(`${calendar.id}: ${message(e)}`);
      }
    }

    // Calendars that are gone or hidden no longer show.
    const ids = calendars.map((c) => c.id);
    if (ids.length > 0) {
      const { error } = await supabase
        .from('calendar_events')
        .delete()
        .not('calendar_id', 'in', `(${ids.map((id) => `"${id}"`).join(',')})`);
      if (error) errors.push(error.message);
    }

    return Response.json(errors.length ? { ok: false, errors } : { ok: true });
  } catch (e) {
    return Response.json({ error: message(e) }, { status: 500 });
  }
});

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Trades the stored refresh token (from `pnpm calendar:auth`) for an access token. */
async function accessToken(): Promise<string> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: Deno.env.get('GOOGLE_CLIENT_ID') ?? '',
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '',
      refresh_token: Deno.env.get('GOOGLE_REFRESH_TOKEN') ?? '',
      grant_type: 'refresh_token',
    }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`Google token: ${body.error ?? response.status}`);
  return body.access_token as string;
}

async function google<T>(token: string, path: string, params: Record<string, string> = {}) {
  const url = `${API}${path}?${new URLSearchParams(params)}`;
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(`Google ${path}: ${response.status} ${body?.error?.message ?? ''}`.trim());
  }
  return (await response.json()) as T;
}

async function listCalendars(token: string): Promise<CalendarListEntry[]> {
  const body = await google<{ items: CalendarListEntry[] }>(token, '/users/me/calendarList', {
    minAccessRole: 'reader',
  });
  return body.items.filter((c) => c.selected !== false && !c.hidden);
}

/** Google's event colour palette: colorId → hex. */
async function colours(token: string): Promise<Record<string, string>> {
  const body = await google<{ event: Record<string, { background: string }> }>(token, '/colors');
  return Object.fromEntries(Object.entries(body.event).map(([id, c]) => [id, c.background]));
}

async function syncCalendar(
  token: string,
  calendar: CalendarListEntry,
  eventColours: Record<string, string>,
  runStart: string,
) {
  const now = Date.now();
  const params: Record<string, string> = {
    singleEvents: 'true',
    maxResults: '2500',
    timeMin: new Date(now - PAST_DAYS * 86_400_000).toISOString(),
    timeMax: new Date(now + FUTURE_DAYS * 86_400_000).toISOString(),
  };
  const events: GoogleEvent[] = [];
  let pageToken: string | undefined;
  do {
    const page = await google<{ items: GoogleEvent[]; nextPageToken?: string }>(
      token,
      `/calendars/${encodeURIComponent(calendar.id)}/events`,
      pageToken ? { ...params, pageToken } : params,
    );
    events.push(...page.items);
    pageToken = page.nextPageToken;
  } while (pageToken);

  const rows = events
    .filter((e) => e.status !== 'cancelled' && (e.start?.date || e.start?.dateTime))
    .map((e) => {
      const allDay = Boolean(e.start?.date);
      return {
        calendar_id: calendar.id,
        event_id: e.id,
        title: e.summary ?? '',
        location: e.location ?? null,
        all_day: allDay,
        starts_at: allDay ? null : e.start!.dateTime!,
        ends_at: allDay ? null : (e.end?.dateTime ?? e.start!.dateTime!),
        start_day: allDay ? e.start!.date! : null,
        end_day: allDay ? (e.end?.date ?? e.start!.date!) : null,
        color: (e.colorId && eventColours[e.colorId]) || calendar.backgroundColor || '#9e69af',
        event_type: e.eventType ?? 'default',
        synced_at: runStart,
      };
    });

  if (rows.length > 0) {
    const { error } = await supabase
      .from('calendar_events')
      .upsert(rows, { onConflict: 'calendar_id,event_id' });
    if (error) throw new Error(error.message);
  }
  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('calendar_id', calendar.id)
    .lt('synced_at', runStart);
  if (error) throw new Error(error.message);
}
