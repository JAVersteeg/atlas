// Sends push notifications through Expo's push service; shared by every function that notifies.
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
// Expo accepts at most 100 messages per request.
const BATCH_SIZE = 100;

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

interface PushTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

/** Sends the messages. Resolves to the tokens Expo says are dead, so the caller can drop them. */
export async function sendPush(messages: PushMessage[]): Promise<string[]> {
  const invalidTokens: string[] = [];

  for (let start = 0; start < messages.length; start += BATCH_SIZE) {
    const batch = messages.slice(start, start + BATCH_SIZE);
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(batch.map((message) => ({ ...message, sound: 'default' }))),
    });
    if (!response.ok) throw new Error(`Expo push failed: HTTP ${response.status}`);

    const { data: tickets } = (await response.json()) as { data: PushTicket[] };
    tickets.forEach((ticket, index) => {
      if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
        invalidTokens.push(batch[index].to);
      }
    });
  }

  return invalidTokens;
}
