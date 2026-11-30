import {
  Activity,
  Bike,
  Dumbbell,
  Footprints,
  type LucideIcon,
  Mountain,
  Waves,
} from 'lucide-react-native';

import { sportLabel } from '@/features/training/sports';
import type { Sport } from '@/types/database';

const ICONS: Record<Sport, LucideIcon> = {
  kracht: Dumbbell,
  hardlopen: Footprints,
  fietsen: Bike,
  zwemmen: Waves,
  wandelen: Mountain,
  overig: Activity,
};

interface SportIconProps {
  sport: Sport;
  size?: number;
  color: string;
}

/** The icon for a sport, labelled with its name for screen readers. */
export function SportIcon({ sport, size = 18, color }: SportIconProps) {
  const Icon = ICONS[sport];
  return (
    <Icon
      size={size}
      color={color}
      strokeWidth={1.75}
      accessible
      accessibilityLabel={sportLabel(sport)}
    />
  );
}
