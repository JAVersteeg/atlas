import { type NavigationAction, useNavigation, usePreventRemove } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Every way back (header, hardware key, gesture) from a changed form saves it first. `save` resolves
 * to the error that keeps the screen open, or null once stored. `close` leaves without saving.
 */
export function useSaveOnLeave(dirty: boolean, save: () => Promise<string | null>) {
  const navigation = useNavigation();
  const [error, setError] = useState<string | null>(null);
  // Set once the screen may close, with the back action that was held up.
  const [exit, setExit] = useState<{ action: NavigationAction | null } | null>(null);
  const saving = useRef(false);

  // Leave only after the render that lifts the guard.
  useEffect(() => {
    if (!exit) return;
    if (exit.action) navigation.dispatch(exit.action);
    else navigation.goBack();
  }, [exit, navigation]);

  async function leave(action: NavigationAction) {
    if (saving.current) return;
    saving.current = true;
    const saveError = await save();
    saving.current = false;
    setError(saveError);
    if (saveError === null) setExit({ action });
  }
  usePreventRemove(dirty && !exit, ({ data }) => void leave(data.action));

  const close = useCallback(() => setExit({ action: null }), []);
  return { error, setError, close };
}
