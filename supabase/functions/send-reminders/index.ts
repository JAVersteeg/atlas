// Pushes the reminders that came due. pg_cron calls this every minute over the internal network.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { sendPush } from '../_shared/push.ts';

// The service-role key is injected by the platform; it never lives in the repo.
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async () => {
  const { data: due, error: dueError } = await supabase
    .from('todos')
    .select('id, title')
    .is('completed_at', null)
    .not('remind_at', 'is', null)
    .lte('remind_at', new Date().toISOString());
  if (dueError) return fail(dueError.message);
  if (due.length === 0) return Response.json({ sent: 0 });

  const { data: devices, error: devicesError } = await supabase
    .from('push_devices')
    .select('expo_token');
  if (devicesError) return fail(devicesError.message);

  if (devices.length > 0) {
    try {
      const invalidTokens = await sendPush(
        due.flatMap((todo) =>
          devices.map((device) => ({
            to: device.expo_token,
            title: 'Herinnering',
            body: todo.title,
            data: { todoId: todo.id },
          })),
        ),
      );
      if (invalidTokens.length > 0) {
        await supabase.from('push_devices').delete().in('expo_token', invalidTokens);
      }
    } catch (error) {
      // The reminders stay due, so the next run tries again.
      return fail(error instanceof Error ? error.message : String(error));
    }
  }

  // Sent (or no device to send to): the reminder has done its job.
  const { error: clearError } = await supabase
    .from('todos')
    .update({ remind_at: null })
    .in(
      'id',
      due.map((todo) => todo.id),
    );
  if (clearError) return fail(clearError.message);

  return Response.json({ sent: due.length });
});

function fail(message: string): Response {
  console.error(message);
  return Response.json({ error: message }, { status: 500 });
}
