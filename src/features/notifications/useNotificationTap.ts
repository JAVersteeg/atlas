import { DEFAULT_ACTION_IDENTIFIER, useLastNotificationResponse } from 'expo-notifications';
import { useEffect, useRef } from 'react';

import { notificationTarget } from '@/features/notifications/notificationTarget';
import { navigationRef } from '@/navigation/navigationRef';

/** Opens what a tapped push is about. `navigationReady` holds it back until navigation exists. */
export function useNotificationTap(navigationReady: boolean) {
  const response = useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!navigationReady || !response) return;
    const id = response.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    if (response.actionIdentifier !== DEFAULT_ACTION_IDENTIFIER) return;

    const target = notificationTarget(response.notification.request.content.data);
    if (target?.screen === 'EmailMessage') {
      navigationRef.navigate('EmailMessage', { messageId: target.messageId });
    } else if (target?.screen === 'TodoEdit') {
      navigationRef.navigate('TodoEdit', { todoId: target.todoId });
    } else if (target?.screen === 'Mailbox') {
      navigationRef.navigate('Tabs', { screen: 'E-mail' });
    } else if (target?.screen === 'Habits') {
      navigationRef.navigate('Tabs', { screen: 'Gewoontes' });
    }
  }, [navigationReady, response]);
}
