import { differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { Flag } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import type { FlaggedMail } from '@/features/dashboard/hooks/useMailSummary';
import { senderLabel } from '@/features/email/mailFormat';
import { SportIcon } from '@/features/training/components/SportIcon';
import type { TrainingDay } from '@/features/training/nextTrainings';
import { fromDayKey } from '@/lib/days';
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
  const name = format(fromDayKey(day), 'EEEE', { locale: nl });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function Heading({ title, aside }: { title: string; aside?: string }) {
  return (
    <View className="mb-1.5 flex-row items-baseline justify-between">
      <Text className="font-engraved text-base font-normal">{title}</Text>
      {aside ? (
        <Text className="font-geo text-[11px] font-normal text-ink-subtle">{aside}</Text>
      ) : null}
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
    <View className="mt-5 flex-row gap-4 border-t border-accent-softLine pt-3">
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
                <Flag size={13} color={palette.accent.DEFAULT} strokeWidth={2} />
                <Text className="flex-1 font-geo text-sm font-normal" numberOfLines={1}>
                  {senderLabel(mail.from_name, mail.from_address)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={onOpenInbox} className="py-1">
            <Text className="font-engraved text-xl font-normal">{unread ?? '–'}</Text>
            <Text className="font-geo text-xs font-normal text-ink-subtle">
              ongelezen, niets gemarkeerd
            </Text>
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
                <SportIcon sport={item.sport} color={palette.calendar.sport} />
                <Text className="flex-1 font-geo text-sm font-normal" numberOfLines={1}>
                  {item.name}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text className="py-1 font-geo text-sm font-normal text-ink-subtle">Niets gepland</Text>
        )}
      </Pressable>
    </View>
  );
}
