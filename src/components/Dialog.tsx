import { Modal, Pressable, ScrollView, View } from 'react-native';

const SHOW_DELAY_MS = 150;

interface DialogProps {
  onClose: () => void;
  /** Called once the dialog is on screen, e.g. to focus its first field. */
  onShow?: () => void;
  /** Centres the card; the default top spot leaves room for the keyboard. */
  centered?: boolean;
  /** A slimmer card, for a single short field. */
  narrow?: boolean;
  children: React.ReactNode;
}

/**
 * A dialog card near the top of a dimmed screen. Inside a ScrollView that keeps taps, so with the
 * keyboard open a button works on the first press instead of the press only dismissing the keyboard.
 */
export function Dialog({
  onClose,
  onShow,
  centered = false,
  narrow = false,
  children,
}: DialogProps) {
  // Android fires onShow before the dialog window has focus, so an immediate focus() opens no keyboard.
  const handleShow = onShow ? () => void setTimeout(onShow, SHOW_DELAY_MS) : undefined;

  return (
    <Modal transparent animationType="fade" onShow={handleShow} onRequestClose={onClose}>
      <ScrollView
        className="flex-1 bg-black/60"
        contentContainerClassName={`flex-grow items-center px-6 pb-6 ${centered ? 'justify-center pt-6' : 'pt-24'}`}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable accessibilityLabel="Sluiten" className="absolute inset-0" onPress={onClose} />
        <View
          className={`w-full ${narrow ? 'max-w-[17rem]' : 'max-w-sm'} gap-4 rounded-lg border border-line bg-surface-muted p-5`}
        >
          {children}
        </View>
      </ScrollView>
    </Modal>
  );
}
