import { openDB, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION, type Backup } from './db';

/**
 * Before the first upgrade of a library made by an older version (database
 * version 1, Imitatio 0.1), the app offers a backup of the library exactly as
 * it is. The upgrade itself only adds stores and is atomic, but the old
 * version cannot open the upgraded library, so this backup is the only way to
 * go back to 0.1 with the same data.
 */

/**
 * The version of an existing library older than this app's, or null.
 * Uses indexedDB.databases() (Chrome 71+, Safari 14+, Firefox 126+). Where it is
 * missing, returns null and the app upgrades as before. It never opens the
 * database, so it cannot create or upgrade one.
 */
export async function olderLibraryVersion(timeoutMs = 1500): Promise<number | null> {
  try {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return null;
    const list = await Promise.race([indexedDB.databases(), new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))]);
    const entry = list?.find((x) => x.name === DB_NAME);
    return entry?.version && entry.version < DB_VERSION ? entry.version : null;
  } catch {
    return null;
  }
}

/** Opens the existing library at its own version: no upgrade runs. Close it after use. */
export async function openOlderLibrary(version: number): Promise<IDBPDatabase<unknown>> {
  return openDB(DB_NAME, version, {
    upgrade() {
      // Opening at the existing version never calls upgrade; if it does, the
      // library vanished in between. Abort rather than create an empty one.
      throw new Error('The library changed while it was being read.');
    },
  });
}

/**
 * The library's texts, progress and statistics in the version-1 backup format,
 * which both Imitatio 0.1 and 0.2 can restore.
 */
export async function exportOlderLibrary(d: IDBPDatabase<unknown>): Promise<Backup> {
  const get = async (s: string) => ((d.objectStoreNames as DOMStringList).contains(s) ? ((await d.getAll(s as never)) as never[]) : []);
  return { app: 'imitatio', version: 1, exportedAt: new Date().toISOString(), docs: await get('docs'), progress: await get('progress'), daily: await get('daily') };
}

export async function countOlderRecordings(d: IDBPDatabase<unknown>): Promise<number> {
  return (d.objectStoreNames as DOMStringList).contains('recordings') ? d.count('recordings' as never) : 0;
}
