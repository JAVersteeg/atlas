import { type CalendarEvent, isOwnSport } from '@/features/calendar/calendarEvent';
import { sportFromTitle } from '@/features/training/sports';
import { toDayKey } from '@/lib/days';
import type { Database, Sport } from '@/types/database';

export type PlannedTraining = Database['public']['Tables']['planned_trainings']['Row'];

export interface TrainingItem {
  id: string;
  sport: Sport;
  name: string;
}

export interface TrainingDay {
  day: string;
  items: TrainingItem[];
}

function eventDay(event: CalendarEvent): string | null {
  if (event.all_day) return event.start_day;
  return event.starts_at ? toDayKey(new Date(event.starts_at)) : null;
}

/**
 * The first day after today with a training: what's planned in Atlas, plus green calendar events
 * that no planned training is linked to (their sport guessed from the title).
 */
export function nextTrainings(
  planned: PlannedTraining[],
  events: CalendarEvent[],
  today: string,
): TrainingDay | null {
  const linked = new Set(planned.map((p) => p.calendar_event_id).filter(Boolean));
  const candidates: (TrainingItem & { day: string; order: number })[] = [];
  for (const p of planned) {
    if (p.day > today)
      candidates.push({ id: p.id, sport: p.sport, name: p.name, day: p.day, order: 0 });
  }
  for (const event of events) {
    const day = eventDay(event);
    if (!day || day <= today || linked.has(event.id) || !isOwnSport(event)) {
      continue;
    }
    const startsAt = event.starts_at ? new Date(event.starts_at).getTime() : 0;
    candidates.push({
      id: event.id,
      sport: sportFromTitle(event.title),
      name: event.title,
      day,
      order: startsAt,
    });
  }
  if (candidates.length === 0) return null;
  const day = candidates.reduce((min, c) => (c.day < min ? c.day : min), candidates[0].day);
  const items = candidates
    .filter((c) => c.day === day)
    .sort((a, b) => a.order - b.order)
    .map(({ id, sport, name }) => ({ id, sport, name }));
  return { day, items };
}
