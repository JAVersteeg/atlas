import { View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { OptionRow } from '@/components/OptionRow';
import { SectionTitle } from '@/components/Typography';
import { SportIcon } from '@/features/training/components/SportIcon';
import { SPORTS } from '@/features/training/sports';
import { palette } from '@/theme/palette';
import type { Sport } from '@/types/database';

interface SportPickerDialogProps {
  value: Sport;
  onSelect: (sport: Sport) => void;
  onClose: () => void;
}

/** The sports as rows with their icon; tapping one picks it. */
export function SportPickerDialog({ value, onSelect, onClose }: SportPickerDialogProps) {
  return (
    <Dialog onClose={onClose}>
      <SectionTitle>Sport</SectionTitle>
      <View>
        {SPORTS.map((sport) => (
          <OptionRow
            key={sport.value}
            label={sport.label}
            icon={<SportIcon sport={sport.value} color={palette.calendar.sport} />}
            selected={sport.value === value}
            onPress={() => onSelect(sport.value)}
          />
        ))}
      </View>
    </Dialog>
  );
}
