export interface Notice {
  title: string;
  body?: string;
}

type Listener = (notice: Notice) => void;

const listeners = new Set<Listener>();

/** Shows a message in the app's notice dialog (`NoticeHost`, mounted once in App.tsx), from anywhere. */
export function showNotice(notice: Notice): void {
  listeners.forEach((listener) => listener(notice));
}

/** Hears every `showNotice`; returns the unsubscribe. */
export function subscribeNotices(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
