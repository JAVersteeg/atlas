import { useCallback, useRef, useState } from 'react';

/**
 * Which block's tooltip is open. Spread `closeOnTouch` on the screen's root view: any touch closes
 * the tooltip without swallowing the touch, so a tap elsewhere still does its own thing. Tapping
 * the open block itself only closes it, rather than closing and reopening.
 */
export function useTooltipSelection() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The id open when the current touch began; read by `select` at the end of that same tap.
  const openAtTouch = useRef<string | null>(null);

  const select = useCallback((id: string) => {
    const wasOpen = openAtTouch.current === id;
    openAtTouch.current = null;
    if (!wasOpen) setSelectedId(id);
  }, []);

  const closeOnTouch = {
    onStartShouldSetResponderCapture: () => {
      openAtTouch.current = selectedId;
      if (selectedId !== null) setSelectedId(null);
      return false;
    },
  };

  const close = useCallback(() => setSelectedId(null), []);

  return { selectedId, select, close, closeOnTouch };
}
