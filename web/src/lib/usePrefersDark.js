import { useSyncExternalStore } from 'react';

/** Reactive prefers-color-scheme: dark. Used to pick logo/pattern variants. */
export default function usePrefersDark() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}
