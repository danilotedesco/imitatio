import { useSyncExternalStore } from 'react';

export interface Route {
  name: 'home' | 'library' | 'import' | 'doc' | 'align' | 'audio' | 'practice' | 'review' | 'progress' | 'settings' | 'about' | 'notfound';
  id?: string;
  query: URLSearchParams;
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const query = new URLSearchParams(qs ?? '');
  switch (parts[0] ?? '') {
    case '':
      return { name: 'home', query };
    case 'library':
      return { name: 'library', query };
    case 'import':
      return { name: 'import', query };
    case 'doc':
      return { name: 'doc', id: parts[1], query };
    case 'practice':
      return { name: 'practice', id: parts[1], query };
    case 'align':
      return { name: 'align', id: parts[1], query };
    case 'audio':
      return { name: 'audio', id: parts[1], query };
    case 'review':
      return { name: 'review', query };
    case 'about':
      return { name: 'about', query };
    case 'progress':
      return { name: 'progress', query };
    case 'settings':
      return { name: 'settings', query };
    default:
      return { name: 'notfound', query };
  }
}

export function navigate(to: string) {
  location.hash = to.startsWith('#') ? to : `#${to}`;
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    () => location.hash,
  );
  return parseHash(hash);
}
