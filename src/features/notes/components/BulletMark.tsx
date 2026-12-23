import { View } from 'react-native';

import { Text } from '@/components/Text';
import { NOTE_TEXT_CLASS } from '@/features/notes/noteType';

const COLUMN_PX = 13;

/** The bullet in front of a list line in a note: a dot, or a dash on a nested line. */
export function BulletMark({ depth }: { depth: number }) {
  return (
    <View className="self-start" style={{ width: COLUMN_PX }}>
      {/* As tall as a line of text, so the bullet stays on the first one when the text wraps. */}
      <Text className={`opacity-0 ${NOTE_TEXT_CLASS}`}> </Text>
      <View className="absolute inset-0 justify-center">
        <View
          className={
            depth === 0 ? 'h-[5px] w-[5px] rounded-full bg-accent' : 'h-px w-1.5 bg-accent'
          }
        />
      </View>
    </View>
  );
}
