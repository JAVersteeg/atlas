import { useCallback, useEffect, useState } from 'react';

import { senderKey } from '@/features/email/mailFormat';
import { supabase } from '@/lib/supabase';

/** Whether a sender is a VIP, whose new mail is flagged and pushed; `toggle` flips it. */
export function useSenderVip(address: string | null) {
  const key = address ? senderKey(address) : null;
  const [isVip, setIsVip] = useState(false);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void supabase
      .from('mail_vips')
      .select('address')
      .eq('address', key)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled && !error) setIsVip(data !== null);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  /** Resolves to true once the change is stored; the screen changes first and goes back if not. */
  const toggle = useCallback(async (): Promise<boolean> => {
    if (!key) return false;
    const next = !isVip;
    setIsVip(next);
    const { error } = next
      ? await supabase
          .from('mail_vips')
          .upsert({ address: key }, { onConflict: 'address', ignoreDuplicates: true })
      : await supabase.from('mail_vips').delete().eq('address', key);
    if (error) setIsVip(!next);
    return !error;
  }, [key, isVip]);

  return { isVip, toggle };
}
