import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type { DailyStats, DocProgress, DocTranslation, ImitatioDoc, RecordingEntry, ReviewItem, SessionRecord } from '../core/types';

export interface MediaEntry {
  docId: string;
  blob: Blob;
  mime: string;
  size: number;
  fileName?: string;
  createdAt: number;
}

export interface ImitatioDB extends DBSchema {
  docs: { key: string; value: ImitatioDoc; indexes: { updatedAt: number } };
  progress: { key: string; value: DocProgress };
  recordings: { key: string; value: RecordingEntry; indexes: { docId: string } };
  daily: { key: string; value: DailyStats };
  // Added in version 2:
  review: { key: string; value: ReviewItem; indexes: { docId: string; due: string } };
  sessions: { key: string; value: SessionRecord; indexes: { date: string; docId: string } };
  media: { key: string; value: MediaEntry };
}

/**
 * Database versions:
 *   1 (v0.1.0): docs, progress, recordings, daily
 *   2 (v0.2.0): + review (marked segments), sessions (activity log), media (imported audio)
 * Upgrades only ever add stores; existing stores and their data are never
 * modified or deleted by a migration.
 */
export const DB_NAME = 'imitatio';
export const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<ImitatioDB>> | null = null;

/**
 * True while opening the database is blocked by another Imitatio tab or window
 * that still has an older version open (for example v0.1 during the upgrade to
 * version 2). The open completes as soon as that tab is closed or reloaded; until
 * then the app shows a message instead of waiting silently.
 */
let blockedNow = false;
const blockedListeners = new Set<() => void>();
function setBlocked(v: boolean) {
  if (blockedNow === v) return;
  blockedNow = v;
  blockedListeners.forEach((l) => l());
}
export function isDatabaseBlocked() {
  return blockedNow;
}
export function onDatabaseBlocked(cb: () => void): () => void {
  blockedListeners.add(cb);
  return () => blockedListeners.delete(cb);
}

export function db() {
  if (!dbPromise) {
    const opening = openDB<ImitatioDB>(DB_NAME, DB_VERSION, {
      upgrade(d, oldVersion, _newVersion, tx) {
        // If the upgrade fails, the whole version change is rolled back (the old
        // library stays as it was) and openDB rejects; the transaction's own
        // rejection is expected and handled here.
        tx.done.catch(() => undefined);
        if (oldVersion < 1) {
          const docs = d.createObjectStore('docs', { keyPath: 'id' });
          docs.createIndex('updatedAt', 'updatedAt');
          d.createObjectStore('progress', { keyPath: 'docId' });
          const rec = d.createObjectStore('recordings', { keyPath: 'key' });
          rec.createIndex('docId', 'docId');
          d.createObjectStore('daily', { keyPath: 'date' });
        }
        if (oldVersion < 2) {
          const review = d.createObjectStore('review', { keyPath: 'key' });
          review.createIndex('docId', 'docId');
          review.createIndex('due', 'due');
          const sessions = d.createObjectStore('sessions', { keyPath: 'id' });
          sessions.createIndex('date', 'date');
          sessions.createIndex('docId', 'docId');
          d.createObjectStore('media', { keyPath: 'docId' });
        }
      },
      blocked() {
        setBlocked(true);
      },
      blocking() {
        // Another tab wants to upgrade the database: close so it can proceed.
        void dbPromise?.then((x) => x.close());
        dbPromise = null;
      },
    });
    dbPromise = opening;
    opening.then(
      () => setBlocked(false),
      () => {
        setBlocked(false);
        if (dbPromise === opening) dbPromise = null; // allow a retry instead of caching the failure
      },
    );
  }
  return dbPromise;
}

/** For tests: forget the cached connection. */
export function _resetDbForTests() {
  dbPromise = null;
  blockedNow = false;
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// ---------- documents ----------

export async function listDocs(): Promise<ImitatioDoc[]> {
  const all = await (await db()).getAll('docs');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDoc(id: string) {
  return (await db()).get('docs', id);
}

export async function saveDoc(doc: ImitatioDoc) {
  await (await db()).put('docs', { ...doc, updatedAt: Date.now() });
  requestPersistence();
}

export async function touchDoc(id: string) {
  const d = await getDoc(id);
  if (d) await (await db()).put('docs', { ...d, updatedAt: Date.now() });
}

export async function deleteDoc(id: string) {
  const d = await db();
  const tx = d.transaction(['docs', 'progress', 'recordings', 'review', 'media'], 'readwrite');
  await tx.objectStore('docs').delete(id);
  await tx.objectStore('progress').delete(id);
  await tx.objectStore('media').delete(id);
  for (const k of await tx.objectStore('recordings').index('docId').getAllKeys(id)) await tx.objectStore('recordings').delete(k);
  for (const k of await tx.objectStore('review').index('docId').getAllKeys(id)) await tx.objectStore('review').delete(k);
  await tx.done;
}

// ---------- progress ----------

export async function getProgress(docId: string) {
  return (await db()).get('progress', docId);
}

export async function saveProgress(p: DocProgress) {
  await (await db()).put('progress', { ...p, updatedAt: Date.now() });
}

export async function listProgress(): Promise<DocProgress[]> {
  return (await db()).getAll('progress');
}

// ---------- recordings ----------

export const recKey = (docId: string, segId: string) => `${docId}:${segId}`;

export async function saveRecording(docId: string, segId: string, blob: Blob, durationMs: number) {
  requestPersistence();
  await (await db()).put('recordings', { key: recKey(docId, segId), docId, segId, blob, mime: blob.type, durationMs, createdAt: Date.now() });
}

export async function getRecording(docId: string, segId: string) {
  return (await db()).get('recordings', recKey(docId, segId));
}

export async function deleteRecording(docId: string, segId: string) {
  await (await db()).delete('recordings', recKey(docId, segId));
}

export async function countRecordings(docId?: string) {
  const d = await db();
  return docId ? d.countFromIndex('recordings', 'docId', docId) : d.count('recordings');
}

export async function deleteAllRecordings(docId?: string) {
  const d = await db();
  if (!docId) return d.clear('recordings');
  const tx = d.transaction('recordings', 'readwrite');
  for (const k of await tx.store.index('docId').getAllKeys(docId)) await tx.store.delete(k);
  await tx.done;
}

// ---------- daily stats ----------

export function localDate(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const STAT_FIELDS = ['listenMs', 'speakMs', 'segments', 'plays', 'recordedMs', 'reviews'] as const;

export function emptyStats(date: string): Required<DailyStats> {
  return { date, listenMs: 0, speakMs: 0, segments: 0, plays: 0, recordedMs: 0, reviews: 0 };
}

export async function addStats(delta: Partial<Omit<DailyStats, 'date'>>, date = localDate()) {
  const d = await db();
  const tx = d.transaction('daily', 'readwrite');
  const cur = { ...emptyStats(date), ...((await tx.store.get(date)) ?? {}) };
  for (const f of STAT_FIELDS) cur[f] = (cur[f] ?? 0) + Math.max(0, delta[f] ?? 0);
  await tx.store.put(cur);
  await tx.done;
}

export async function listStats(): Promise<DailyStats[]> {
  return (await db()).getAll('daily');
}

// ---------- review (marked segments) ----------

export async function listReview(docId?: string): Promise<ReviewItem[]> {
  const d = await db();
  return docId ? d.getAllFromIndex('review', 'docId', docId) : d.getAll('review');
}

export async function getReview(key: string) {
  return (await db()).get('review', key);
}

export async function putReview(item: ReviewItem) {
  await (await db()).put('review', item);
}

export async function deleteReview(key: string) {
  await (await db()).delete('review', key);
}

// ---------- sessions ----------

export async function saveSession(s: SessionRecord) {
  await (await db()).put('sessions', s);
}

export async function listSessions(): Promise<SessionRecord[]> {
  const all = await (await db()).getAll('sessions');
  return all.sort((a, b) => b.startedAt - a.startedAt);
}

export async function getSession(id: string) {
  return (await db()).get('sessions', id);
}

// ---------- media (imported audio) ----------

export async function saveMedia(m: MediaEntry) {
  await (await db()).put('media', m);
  requestPersistence();
}

export async function getMedia(docId: string) {
  return (await db()).get('media', docId);
}

// ---------- backup ----------

/**
 * Lightweight backup (JSON). Versions:
 *   1 (v0.1): docs, progress, daily
 *   2 (v0.2.0 RC1): + review, sessions
 *   3 (v0.2.0 RC3): + settings (preferences, practice settings, guided routine, chosen voices)
 *     v0.3 keeps format 3: documents may carry an optional `translation` field. Older
 *     versions restore such documents and keep the field untouched, and v0.3 restores
 *     every older backup, so the format number did not need to change.
 * Recordings and imported audio are never included; the complete backup (ZIP,
 * storage/completeBackup.ts) adds them.
 */
export const BACKUP_VERSION = 3;

export interface Backup {
  app: 'imitatio';
  version: 1 | 2 | 3;
  exportedAt: string;
  appVersion?: string;
  docs: ImitatioDoc[];
  progress: DocProgress[];
  daily: DailyStats[];
  review?: ReviewItem[];
  sessions?: SessionRecord[];
  /** Version 3: the app settings object as stored on the device. */
  settings?: unknown;
}

export interface RestoreCounts {
  docs: number;
  review: number;
  sessions: number;
  /** Translations that were damaged and left out (their documents were restored without them). */
  droppedTranslations?: number;
  /** Corrected alignments that were damaged and left out (the translation was kept, aligned automatically). */
  droppedAlignments?: number;
  /** Version 3 backups: the settings to apply (validated by the caller). */
  settings?: unknown;
}

/** Export documents, progress, statistics, marked segments, session history and (if given) settings. No recordings, no audio files. */
export async function exportBackup(appVersion?: string, settings?: unknown): Promise<Backup> {
  const d = await db();
  return {
    app: 'imitatio',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion,
    docs: await d.getAll('docs'),
    progress: await d.getAll('progress'),
    daily: await d.getAll('daily'),
    review: await d.getAll('review'),
    sessions: await d.getAll('sessions'),
    ...(settings !== undefined ? { settings } : {}),
  };
}

function isObj(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object';
}

/**
 * Keeps a document's translation only if it is well formed, and its corrected
 * alignment only if that is well formed too. A damaged translation never stops
 * the document itself from being restored.
 */
export function sanitiseTranslation(t: unknown): DocTranslation | undefined {
  if (!isObj(t) || typeof t.text !== 'string' || typeof t.lang !== 'string' || !t.text.trim()) return undefined;
  const out: DocTranslation = { lang: t.lang, text: t.text };
  if (isObj(t.source) && typeof t.source.kind === 'string') out.source = t.source as DocTranslation['source'];
  if (t.split === 'lines') out.split = 'lines';
  const alignment = sanitiseAlignment(t.alignment);
  if (alignment) out.alignment = alignment;
  return out;
}

const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');

/** A stored alignment, or undefined if it is missing or damaged. Optional parts that are damaged are dropped on their own. */
export function sanitiseAlignment(a: unknown): DocTranslation['alignment'] {
  if (!isObj(a) || typeof a.key !== 'string' || !Array.isArray(a.beads) || !a.beads.every((b) => Array.isArray(b) && b.length === 2 && b.every((x) => Number.isInteger(x) && x >= 0))) return undefined;
  const beads = a.beads as [number, number][];
  const out: NonNullable<DocTranslation['alignment']> = { key: a.key, beads, updatedAt: Number(a.updatedAt) || 0 };
  if (isStrings(a.targetIds) && isStrings(a.refIds)) {
    const nt = beads.reduce((n, b) => n + b[0], 0);
    const nr = beads.reduce((n, b) => n + b[1], 0);
    if (a.targetIds.length === nt && a.refIds.length === nr) {
      out.targetIds = a.targetIds;
      out.refIds = a.refIds;
    }
  }
  if (Array.isArray(a.checked) && a.checked.length === beads.length && a.checked.every((x) => typeof x === 'boolean')) out.checked = a.checked;
  return out;
}

/** Throws a readable error unless `data` is a backup this version can restore. */
export function validateBackup(data: unknown): Backup {
  if (!isObj(data) || data.app !== 'imitatio' || !Array.isArray(data.docs)) throw new Error('This file is not an Imitatio backup.');
  if (data.version !== 1 && data.version !== 2 && data.version !== 3) throw new Error('This backup was made by a newer version of Imitatio. Update the app first.');
  return data as unknown as Backup;
}

export type BackupTx = IDBPTransaction<ImitatioDB, ('docs' | 'progress' | 'daily' | 'review' | 'sessions' | 'recordings' | 'media')[], 'readwrite'>;
export const DATA_STORES = ['docs', 'progress', 'daily', 'review', 'sessions'] as const;

/** Writes a validated backup's data into an open transaction (which must include DATA_STORES). Returns what was written. */
export async function writeBackupData(tx: BackupTx, b: Backup): Promise<RestoreCounts & { docIds: Set<string> }> {
  let docs = 0;
  let droppedTranslations = 0;
  let droppedAlignments = 0;
  const docIds = new Set<string>();
  for (const doc of b.docs) {
    if (isObj(doc) && typeof doc.id === 'string' && typeof doc.text === 'string' && typeof doc.lang === 'string') {
      const { translation, ...rest } = doc as ImitatioDoc;
      const tr = sanitiseTranslation(translation);
      if (translation !== undefined && translation !== null && !tr) droppedTranslations++;
      else if (tr && isObj(translation) && (translation as { alignment?: unknown }).alignment !== undefined && !tr.alignment) droppedAlignments++;
      await tx.objectStore('docs').put({ ...rest, title: typeof doc.title === 'string' ? doc.title : 'Untitled', source: isObj(doc.source) ? doc.source : { kind: 'paste' }, ...(tr ? { translation: tr } : {}) });
      docIds.add(doc.id);
      docs++;
    }
  }
  for (const p of b.progress ?? []) if (isObj(p) && typeof p.docId === 'string') await tx.objectStore('progress').put(p);
  for (const s of b.daily ?? []) {
    if (!isObj(s) || typeof s.date !== 'string') continue;
    const cur = { ...emptyStats(s.date), ...((await tx.objectStore('daily').get(s.date)) ?? {}) };
    for (const f of STAT_FIELDS) cur[f] = Math.max(cur[f] ?? 0, Number(s[f]) || 0);
    await tx.objectStore('daily').put(cur);
  }
  let review = 0;
  for (const r of b.review ?? []) {
    if (isObj(r) && typeof r.key === 'string' && typeof r.due === 'string') {
      await tx.objectStore('review').put(r);
      review++;
    }
  }
  let sessions = 0;
  for (const s of b.sessions ?? []) {
    if (isObj(s) && typeof s.id === 'string' && typeof s.date === 'string') {
      await tx.objectStore('sessions').put(s);
      sessions++;
    }
  }
  return { docs, review, sessions, ...(droppedTranslations ? { droppedTranslations } : {}), ...(droppedAlignments ? { droppedAlignments } : {}), docIds, ...(b.version === 3 && isObj(b.settings) ? { settings: b.settings } : {}) };
}

/**
 * Restore a lightweight backup (version 1, 2 or 3) in one transaction: either
 * everything is restored or nothing. Merges into existing data: documents,
 * progress, review items and sessions with the same id are replaced by the
 * backup's copy; daily statistics keep the larger value per field so that
 * restoring the same backup twice does not double-count. Settings are returned
 * for the caller to apply.
 */
export async function importBackup(data: unknown): Promise<RestoreCounts> {
  const b = validateBackup(data);
  const d = await db();
  const tx = d.transaction([...DATA_STORES], 'readwrite') as unknown as BackupTx;
  try {
    const { docIds: _ids, ...counts } = await writeBackupData(tx, b);
    await tx.done;
    return counts;
  } catch (e) {
    abortQuietly(tx);
    await tx.done.catch(() => undefined);
    throw e;
  }
}

/**
 * A write that throws (rather than failing as a request) does not abort the
 * transaction by itself: the earlier writes would still commit. Abort explicitly.
 */
export function abortQuietly(tx: { abort(): void }) {
  try {
    tx.abort();
  } catch {
    /* already committed or aborted */
  }
}

export async function deleteEverything() {
  const d = await db();
  await Promise.all(['docs', 'progress', 'recordings', 'daily', 'review', 'sessions', 'media'].map((s) => d.clear(s as 'docs')));
}

let persistAsked = false;
/** Ask the browser not to evict our storage (important on Safari). */
export function requestPersistence() {
  if (persistAsked || typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  persistAsked = true;
  navigator.storage.persist().catch(() => undefined);
}
