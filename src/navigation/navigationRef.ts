import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '@/navigation/types';

/** Lets code outside a screen navigate, e.g. when a push is tapped. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
