import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { DailyStats, DocProgress, ImitatioDoc, RecordingEntry } from '../core/types';

interface ImitatioDB extends DBSchema {
  docs: { key: string; value: ImitatioDoc; indexes: { updatedAt: number } };
  progress: { key: string; value: DocProgress };
  recordings: { key: string; value: RecordingEntry; indexes: { docId: string } };
  daily: { key: string; value: DailyStats };
}

let dbPromise: Promise<IDBPDatabase<ImitatioDB>> | null = null;

export function db() {
  if (!dbPromise) {
    dbPromise = openDB<ImitatioDB>('imitatio', 1, {
      upgrade(d) {
        const docs = d.createObjectStore('docs', { keyPath: 'id' });
        docs.createIndex('updatedAt', 'updatedAt');
        d.createObjectStore('progress', { keyPath: 'docId' });
        const rec = d.createObjectStore('recordings', { keyPath: 'key' });
        rec.createIndex('docId', 'docId');
        d.createObjectStore('daily', { keyPath: 'date' });
      },
    });
  }
  return dbPromise;
}

/** For tests: forget the cached connection. */
export function _resetDbForTests() {
  dbPromise = null;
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
  const tx = d.transaction(['docs', 'progress', 'recordings'], 'readwrite');
  await tx.objectStore('docs').delete(id);
  await tx.objectStore('progress').delete(id);
  const recs = await tx.objectStore('recordings').index('docId').getAllKeys(id);
  for (const k of recs) await tx.objectStore('recordings').delete(k);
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

export async function addStats(delta: Partial<Omit<DailyStats, 'date'>>, date = localDate()) {
  const d = await db();
  const tx = d.transaction('daily', 'readwrite');
  const cur = (await tx.store.get(date)) ?? { date, listenMs: 0, speakMs: 0, segments: 0 };
  await tx.store.put({
    date,
    listenMs: cur.listenMs + (delta.listenMs ?? 0),
    speakMs: cur.speakMs + (delta.speakMs ?? 0),
    segments: cur.segments + (delta.segments ?? 0),
  });
  await tx.done;
}

export async function listStats(): Promise<DailyStats[]> {
  return (await db()).getAll('daily');
}

// ---------- backup ----------

export interface Backup {
  app: 'imitatio';
  version: 1;
  exportedAt: string;
  docs: ImitatioDoc[];
  progress: DocProgress[];
  daily: DailyStats[];
}

/** Export documents, progress and statistics (recordings are not included). */
export async function exportBackup(): Promise<Backup> {
  const d = await db();
  return { app: 'imitatio', version: 1, exportedAt: new Date().toISOString(), docs: await d.getAll('docs'), progress: await d.getAll('progress'), daily: await d.getAll('daily') };
}

export async function importBackup(data: unknown): Promise<{ docs: number }> {
  const b = data as Backup;
  if (!b || b.app !== 'imitatio' || !Array.isArray(b.docs)) throw new Error('This file is not an Imitatio backup.');
  const d = await db();
  const tx = d.transaction(['docs', 'progress', 'daily'], 'readwrite');
  for (const doc of b.docs) if (doc?.id && typeof doc.text === 'string') await tx.objectStore('docs').put(doc);
  for (const p of b.progress ?? []) if (p?.docId) await tx.objectStore('progress').put(p);
  for (const s of b.daily ?? []) {
    if (!s?.date) continue;
    const cur = await tx.objectStore('daily').get(s.date);
    await tx.objectStore('daily').put(cur ? { date: s.date, listenMs: Math.max(cur.listenMs, s.listenMs), speakMs: Math.max(cur.speakMs, s.speakMs), segments: Math.max(cur.segments, s.segments) } : s);
  }
  await tx.done;
  return { docs: b.docs.length };
}

export async function deleteEverything() {
  const d = await db();
  await Promise.all([d.clear('docs'), d.clear('progress'), d.clear('recordings'), d.clear('daily')]);
}

let persistAsked = false;
/** Ask the browser not to evict our storage (important on Safari). */
export function requestPersistence() {
  if (persistAsked || typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  persistAsked = true;
  navigator.storage.persist().catch(() => undefined);
}
