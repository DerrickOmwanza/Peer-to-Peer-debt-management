import { useSyncExternalStore } from 'react';

/** Reactive media-query hook (e.g. '(min-width: 1024px)'). */
export default function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches
  );
}
