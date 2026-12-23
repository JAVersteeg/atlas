import { MoreVertical } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { type ComponentRef, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { palette } from '@/theme/palette';

export interface DropdownItem {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}

interface DropdownMenuProps {
  items: DropdownItem[];
}

/** A three-dots header button that opens a menu under it, anchored to its right edge. */
export function DropdownMenu({ items }: DropdownMenuProps) {
  const trigger = useRef<ComponentRef<typeof Pressable>>(null);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);

  function open() {
    trigger.current?.measureInWindow((...[, y, , height]) => {
      setAnchor({ top: y + height, right: 20 });
    });
  }

  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel="Meer opties"
        onPress={open}
        className="h-11 w-11 items-center justify-center"
      >
        <MoreVertical size={20} color={palette.ink.DEFAULT} strokeWidth={1.5} />
      </Pressable>
      {anchor ? (
        <Modal transparent animationType="fade" onRequestClose={() => setAnchor(null)}>
          <Pressable
            accessibilityLabel="Sluiten"
            className="flex-1"
            onPress={() => setAnchor(null)}
          >
            <View
              className="absolute min-w-56 rounded border border-line bg-surface-raised py-1"
              style={{ top: anchor.top, right: anchor.right }}
            >
              {items.map(({ label, icon: Icon, onPress }) => (
                <Pressable
                  key={label}
                  accessibilityRole="menuitem"
                  onPress={() => {
                    setAnchor(null);
                    onPress();
                  }}
                  className="h-12 flex-row items-center gap-3 px-4 active:bg-line"
                >
                  <Icon size={18} color={palette.ink.muted} strokeWidth={1.5} />
                  <Text>{label}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </>
  );
}
