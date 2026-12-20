export type NotificationTarget =
  | { screen: 'EmailMessage'; messageId: string }
  | { screen: 'TodoEdit'; todoId: string }
  | { screen: 'Mailbox' }
  | { screen: 'Habits' };

/** Where a tap on a push should lead, from the `data` the server sent with it; null: nowhere. */
export function notificationTarget(data: unknown): NotificationTarget | null {
  if (typeof data !== 'object' || data === null) return null;
  const { messageId, todoId, tab } = data as Record<string, unknown>;
  if (typeof messageId === 'string') return { screen: 'EmailMessage', messageId };
  if (typeof todoId === 'string') return { screen: 'TodoEdit', todoId };
  if (tab === 'mail') return { screen: 'Mailbox' };
  if (tab === 'habits') return { screen: 'Habits' };
  return null;
}
