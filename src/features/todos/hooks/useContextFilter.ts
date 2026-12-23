import { useState } from 'react';

import { useCalendarEvents } from '@/features/calendar/hooks/useCalendarEvents';
import type { TodoContext } from '@/features/todos/todoForm';
import { autoTodoContext } from '@/features/todos/workContext';
import { useNow } from '@/hooks/useNow';

/**
 * Whether a screen shows private or work items: work during a "Werk" block in the agenda, else
 * private. Setting it overrides the agenda until work next starts or ends.
 */
export function useContextFilter(today: string): [TodoContext, (context: TodoContext) => void] {
  const now = useNow();
  const { events } = useCalendarEvents(today, 1);
  const auto = autoTodoContext(events, now);
  const [override, setOverride] = useState<{ context: TodoContext; auto: TodoContext } | null>(
    null,
  );
  const context = override?.auto === auto ? override.context : auto;
  const choose = (next: TodoContext) => setOverride(next === auto ? null : { context: next, auto });
  return [context, choose];
}
