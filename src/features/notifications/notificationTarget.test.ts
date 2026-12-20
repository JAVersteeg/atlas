import { describe, expect, it } from 'vitest';

import { notificationTarget } from '@/features/notifications/notificationTarget';

describe('notificationTarget', () => {
  it('opens the message a mail push is about', () => {
    expect(notificationTarget({ messageId: 'm1' })).toEqual({
      screen: 'EmailMessage',
      messageId: 'm1',
    });
  });

  it('opens the todo a reminder is about', () => {
    expect(notificationTarget({ todoId: 't1' })).toEqual({ screen: 'TodoEdit', todoId: 't1' });
  });

  it('opens the mailbox for a push about several mails', () => {
    expect(notificationTarget({ tab: 'mail' })).toEqual({ screen: 'Mailbox' });
  });

  it('opens the habits tab for a habit reminder', () => {
    expect(notificationTarget({ tab: 'habits' })).toEqual({ screen: 'Habits' });
  });

  it('goes nowhere for other or malformed data', () => {
    expect(notificationTarget({})).toBeNull();
    expect(notificationTarget({ messageId: 5 })).toBeNull();
    expect(notificationTarget(null)).toBeNull();
    expect(notificationTarget('x')).toBeNull();
  });
});
