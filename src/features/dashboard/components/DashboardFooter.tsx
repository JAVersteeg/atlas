import { differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { Flag } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import type { FlaggedMail } from '@/features/dashboard/hooks/useMailSummary';
import { senderLabel } from '@/features/email/mailFormat';
import { SportIcon } from '@/features/training/components/SportIcon';
import type { TrainingDay } from '@/features/training/nextTrainings';
import { capitalize, fromDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

interface DashboardFooterProps {
  flagged: FlaggedMail[];
  unread: number | null;
  training: TrainingDay | null;
  today: string;
  onOpenMail: (messageId: string) => void;
  onOpenInbox: () => void;
  onOpenTrainings: () => void;
}

function trainingTitle(day: string, today: string): string {
  if (differenceInCalendarDays(fromDayKey(day), fromDayKey(today)) === 1) return 'Morgen';
  return capitalize(format(fromDayKey(day), 'EEEE', { locale: nl }));
}

function Heading({ title, aside }: { title: string; aside?: string }) {
  return (
    <View className="mb-1.5 flex-row items-baseline justify-between">
      <Text className="font-display text-base">{title}</Text>
      {aside ? <Text className="text-xs text-ink-subtle">{aside}</Text> : null}
    </View>
  );
}

/** Flagged mail (or the unread count) beside the next day with a training. */
export function DashboardFooter({
  flagged,
  unread,
  training,
  today,
  onOpenMail,
  onOpenInbox,
  onOpenTrainings,
}: DashboardFooterProps) {
  const unreadLabel = unread === null ? undefined : `${unread} ongelezen`;
  return (
    <View className="mt-2 flex-row gap-5 border-t border-line pt-5">
      <View className="flex-1">
        <Pressable accessibilityRole="button" onPress={onOpenInbox}>
          <Heading title="Post" aside={flagged.length > 0 ? unreadLabel : undefined} />
        </Pressable>
        {flagged.length > 0 ? (
          <View className="gap-1">
            {flagged.map((mail) => (
              <Pressable
                key={mail.id}
                accessibilityRole="button"
                accessibilityLabel={`Gemarkeerd: ${mail.subject}`}
                onPress={() => onOpenMail(mail.id)}
                className="flex-row items-center gap-1.5 py-1"
              >
                <Flag size={13} color={palette.accent.DEFAULT} strokeWidth={1.5} />
                <Text className="flex-1 text-sm" numberOfLines={1}>
                  {senderLabel(mail.from_name, mail.from_address)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={onOpenInbox} className="py-1">
            <Text className="font-display text-xl">{unread ?? '–'}</Text>
            <Text className="text-xs text-ink-subtle">ongelezen, niets gemarkeerd</Text>
          </Pressable>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trainingen plannen"
        onPress={onOpenTrainings}
        className="flex-1"
      >
        <Heading title={training ? trainingTitle(training.day, today) : 'Training'} />
        {training ? (
          <View className="gap-1">
            {training.items.map((item) => (
              <View key={item.id} className="flex-row items-center gap-2 py-1">
                <SportIcon sport={item.sport} size={15} color={palette.calendar.sport} />
                <Text className="flex-1 text-sm" numberOfLines={1}>
                  {item.name}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text className="py-1 text-sm text-ink-subtle">Niets gepland</Text>
        )}
      </Pressable>
    </View>
  );
}
