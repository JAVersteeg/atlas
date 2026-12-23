import { Pause, Play, RotateCcw, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Vibration, View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric } from '@/components/Typography';
import { formatDuration } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

const DEFAULT_SECONDS = 90;
const ADJUST_SECONDS = 15;

interface RestTimerProps {
  onClose: () => void;
}

/** A rest countdown that vibrates when it runs out; it only runs while the app is open. */
export function RestTimer({ onClose }: RestTimerProps) {
  const [duration, setDuration] = useState(DEFAULT_SECONDS);
  const [endAt, setEndAt] = useState(() => Date.now() + DEFAULT_SECONDS * 1000);
  const [now, setNow] = useState(() => Date.now());
  // Milliseconds left while paused; null while counting down. Opens paused: play starts it.
  const [pausedLeft, setPausedLeft] = useState<number | null>(DEFAULT_SECONDS * 1000);
  const buzzed = useRef(false);
  const isPaused = pausedLeft !== null;
  const remaining = Math.max(0, Math.ceil((pausedLeft ?? endAt - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (remaining > 0) {
      buzzed.current = false;
    } else if (!buzzed.current) {
      buzzed.current = true;
      Vibration.vibrate([0, 400, 200, 400]);
    }
  }, [remaining]);

  const adjust = (seconds: number) => {
    const next = Math.max(ADJUST_SECONDS, duration + seconds);
    setDuration(next);
    const delta = (next - duration) * 1000;
    if (isPaused) {
      setPausedLeft((left) => Math.max(0, (left ?? 0) + delta));
      return;
    }
    // After "Klaar", +15 counts from now rather than from the moment it ran out.
    setEndAt((previous) => Math.max(previous, Date.now()) + delta);
  };

  const togglePause = () => {
    if (pausedLeft !== null) {
      setEndAt(Date.now() + pausedLeft);
      setPausedLeft(null);
    } else {
      setPausedLeft(Math.max(0, endAt - Date.now()));
    }
  };

  const restart = () => {
    setPausedLeft(null);
    setEndAt(Date.now() + duration * 1000);
  };

  return (
    <View className="flex-row items-center gap-2 rounded border border-line bg-surface-raised px-3 py-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="15 seconden korter"
        onPress={() => adjust(-ADJUST_SECONDS)}
        className="h-10 justify-center rounded px-2"
      >
        <Text className="text-ink-muted">−15</Text>
      </Pressable>
      <Metric
        className={`flex-1 text-center text-3xl ${remaining === 0 ? 'text-accent' : isPaused ? 'text-ink-muted' : 'text-ink'}`}
      >
        {remaining === 0 ? 'Klaar' : formatDuration(remaining)}
      </Metric>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="15 seconden langer"
        onPress={() => adjust(ADJUST_SECONDS)}
        className="h-10 justify-center rounded px-2"
      >
        <Text className="text-ink-muted">+15</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPaused ? 'Doorgaan' : 'Pauzeren'}
        disabled={remaining === 0}
        onPress={togglePause}
        className={`h-10 w-10 items-center justify-center rounded ${remaining === 0 ? 'opacity-30' : ''}`}
      >
        {isPaused ? (
          <Play
            size={18}
            color={palette.accent.DEFAULT}
            fill={palette.accent.DEFAULT}
            strokeWidth={1.5}
          />
        ) : (
          <Pause size={18} color={palette.ink.muted} strokeWidth={1.5} />
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Opnieuw starten"
        onPress={restart}
        className="h-10 w-10 items-center justify-center rounded"
      >
        <RotateCcw size={18} color={palette.ink.muted} strokeWidth={1.5} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Timer sluiten"
        onPress={onClose}
        className="h-10 w-10 items-center justify-center rounded"
      >
        <X size={18} color={palette.ink.muted} strokeWidth={1.5} />
      </Pressable>
    </View>
  );
}
