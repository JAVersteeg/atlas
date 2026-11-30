import { useFocusEffect } from '@react-navigation/native';
import { addDays } from 'date-fns';
import { useCallback, useRef, useState } from 'react';

import type { CalendarEvent } from '@/features/calendar/calendarEvent';
import { fromDayKey, toDayKey } from '@/lib/days';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Agenda laden mislukt. Controleer je verbinding.';

function fetchEvents(fromDay: string, days: number) {
  const start = fromDayKey(fromDay);
  const end = addDays(start, days);
  const toDay = toDayKey(end);
  return supabase
    .from('calendar_events')
    .select('*')
    .or(
      `and(all_day.eq.false,starts_at.lt.${end.toISOString()},ends_at.gt.${start.toISOString()}),` +
        `and(all_day.eq.true,start_day.lt.${toDay},end_day.gt.${fromDay})`,
    )
    .order('starts_at', { ascending: true, nullsFirst: true });
}

/**
 * Calendar events from `fromDay` for `days` days, plus which all-day notes were closed. Reloads
 * whenever the screen comes into focus; closing a note is optimistic.
 */
export function useCalendarEvents(fromDay: string, days: number) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const request = ++latest.current;
      void Promise.all([
        fetchEvents(fromDay, days),
        supabase.from('calendar_note_dismissals').select('event_id'),
      ]).then(([eventsResult, dismissalsResult]) => {
        if (request !== latest.current) return;
        if (eventsResult.error || dismissalsResult.error) {
          setError(LOAD_ERROR);
          return;
        }
        setEvents(eventsResult.data);
        setDismissed(new Set(dismissalsResult.data.map((row) => row.event_id)));
        setError(null);
      });
    }, [fromDay, days]),
  );

  const dismiss = useCallback(async (eventId: string) => {
    setDismissed((current) => new Set(current).add(eventId));
    const { error: insertError } = await supabase
      .from('calendar_note_dismissals')
      .insert({ event_id: eventId });
    if (insertError) {
      setDismissed((current) => {
        const next = new Set(current);
        next.delete(eventId);
        return next;
      });
      setError('Verbergen mislukt. Probeer het opnieuw.');
    }
  }, []);

  return { events, dismissed, dismiss, error };
}
