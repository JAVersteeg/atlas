import { describe, expect, it } from 'vitest';

import { autoTodoContext } from '@/features/todos/workContext';

function block(title: string, start: string, end: string, calendarId = 'owner@gmail.com') {
  return {
    title,
    all_day: false,
    starts_at: `2026-12-21T${start}:00`,
    ends_at: `2026-12-21T${end}:00`,
    calendar_id: calendarId,
  };
}

const at = (time: string) => new Date(`2026-12-21T${time}:00`);

describe('autoTodoContext', () => {
  const events = [block('Werk', '09:00', '17:00'), block('Tandarts', '18:00', '19:00')];

  it('is work during a Werk block and private outside it', () => {
    expect(autoTodoContext(events, at('08:59'))).toBe('private');
    expect(autoTodoContext(events, at('09:00'))).toBe('work');
    expect(autoTodoContext(events, at('16:59'))).toBe('work');
    expect(autoTodoContext(events, at('17:00'))).toBe('private');
    expect(autoTodoContext(events, at('18:30'))).toBe('private');
  });

  it('matches the title loosely but ignores subscribed calendars', () => {
    expect(autoTodoContext([block(' werk ', '09:00', '17:00')], at('10:00'))).toBe('work');
    expect(
      autoTodoContext(
        [block('Werk', '09:00', '17:00', 'x@import.calendar.google.com')],
        at('10:00'),
      ),
    ).toBe('private');
  });
});
