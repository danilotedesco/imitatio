import { useSyncExternalStore } from 'react';

/**
 * Service worker registration with an update prompt.
 *
 * The app used to update automatically, which reloads the page and could
 * interrupt a practice session. Now a new version waits until the learner
 * chooses "Reload" (or closes all Imitatio tabs).
 */
let needRefresh = false;
let offlineReady = false;
let apply: ((reload?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      apply = registerSW({
        immediate: true,
        onNeedRefresh() {
          needRefresh = true;
          emit();
        },
        onOfflineReady() {
          offlineReady = true;
          emit();
        },
      });
    })
    .catch(() => undefined);
}

export function useUpdateState() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => (needRefresh ? 'update' : offlineReady ? 'offline-ready' : 'none'),
  );
}

export function applyUpdate() {
  void apply?.(true);
}

export function dismissUpdate() {
  needRefresh = false;
  offlineReady = false;
  emit();
}
