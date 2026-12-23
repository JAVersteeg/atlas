import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '@/features/calendar/calendarEvent';
import { type PlannedTraining, nextTrainings } from '@/features/training/nextTrainings';
import { sportFromTitle } from '@/features/training/sports';

const TODAY = '2026-11-27';

function planned(id: string, day: string, linkTo: string | null = null): PlannedTraining {
  return {
    id,
    day,
    sport: 'kracht',
    name: id,
    description: null,
    calendar_event_id: linkTo,
    created_at: '',
  };
}

function event(id: string, start: string, color = '#51b749'): CalendarEvent {
  return {
    id,
    calendar_id: 'primary',
    event_id: id,
    title: id,
    location: null,
    all_day: false,
    starts_at: `${start}+01:00`,
    ends_at: `${start}+01:00`,
    start_day: null,
    end_day: null,
    color,
    event_type: 'default',
    synced_at: '',
  };
}

describe('nextTrainings', () => {
  it('takes the first day after today and skips linked events', () => {
    const result = nextTrainings(
      [planned('Push', '2026-11-28', 'gym'), planned('Pull', '2026-11-30')],
      [
        event('Hardlopen', '2026-11-27T18:00:00'),
        event('gym', '2026-11-28T07:30:00'),
        event('Herstelloop', '2026-11-28T17:00:00'),
        event('Lunch', '2026-11-28T12:00:00', '#dbadff'),
        {
          ...event('Training', '2026-11-28T18:00:00'),
          calendar_id: 'x@import.calendar.google.com',
        },
        {
          ...event('Sinterklaasavond', '2026-11-28T00:00:00', '#16a765'),
          calendar_id: 'nl.dutch#holiday@group.v.calendar.google.com',
        },
      ],
      TODAY,
    );
    expect(result).toEqual({
      day: '2026-11-28',
      items: [
        { id: 'Push', sport: 'kracht', name: 'Push' },
        { id: 'Herstelloop', sport: 'hardlopen', name: 'Herstelloop' },
      ],
    });
  });

  it('is null without trainings ahead', () => {
    expect(nextTrainings([planned('old', '2026-11-20')], [], TODAY)).toBeNull();
  });
});

describe('sportFromTitle', () => {
  it.each([
    ['Herstelloop', 'hardlopen'],
    ['Gym: push', 'kracht'],
    ['Fietsen naar Arnhem', 'fietsen'],
    ['Zwemmen', 'zwemmen'],
    ['Padel', 'overig'],
  ] as const)('%s is %s', (title, sport) => {
    expect(sportFromTitle(title)).toBe(sport);
  });
});
