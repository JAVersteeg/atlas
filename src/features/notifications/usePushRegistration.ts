import { useEffect } from 'react';

import { registerForPush } from '@/features/notifications/registerPush';
import { supabase } from '@/lib/supabase';

/** Registers this device for reminders on app start: its token goes into `push_devices`. */
export function usePushRegistration() {
  useEffect(() => {
    async function register() {
      const token = await registerForPush();
      if (!token) return;
      const { error } = await supabase
        .from('push_devices')
        .upsert(
          { expo_token: token, last_seen_at: new Date().toISOString() },
          { onConflict: 'expo_token' },
        );
      if (error) console.warn('Saving the push token failed:', error.message);
    }

    void register();
  }, []);
}
