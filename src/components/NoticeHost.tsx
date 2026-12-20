import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import { type Notice, subscribeNotices } from '@/lib/notice';

/** Shows `showNotice` messages one at a time, in a centred dialog with an OK button. */
export function NoticeHost() {
  const [queue, setQueue] = useState<Notice[]>([]);

  useEffect(() => subscribeNotices((notice) => setQueue((previous) => [...previous, notice])), []);

  const notice = queue[0];
  if (!notice) return null;
  const close = () => setQueue((previous) => previous.slice(1));

  return (
    <Dialog centered onClose={close}>
      <View className="gap-1.5">
        <SectionTitle>{notice.title}</SectionTitle>
        {notice.body ? <Caption>{notice.body}</Caption> : null}
      </View>
      <View className="flex-row justify-end">
        <Pressable
          accessibilityRole="button"
          onPress={close}
          className="h-11 justify-center rounded bg-accent px-5"
        >
          <Text className="font-semibold text-accent-fg">OK</Text>
        </Pressable>
      </View>
    </Dialog>
  );
}
