import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as store from '../../src/storage/db';
import { exportCompleteBackup, NotEnoughSpaceError, readCompleteBackup, restoreCompleteBackup, sha256 } from '../../src/storage/completeBackup';
import { countOlderRecordings, exportOlderLibrary, olderLibraryVersion, openOlderLibrary } from '../../src/storage/legacy';
import { DEFAULT_SETTINGS, normaliseSettings } from '../../src/settings';
import { newReviewItem } from '../../src/core/review';

/** fake-indexeddb: an in-memory implementation of IndexedDB, not a browser database. */
beforeEach(() => {
  (globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  store._resetDbForTests();
});
afterEach(() => vi.restoreAllMocks());

const doc = (id: string, extra: object = {}) => ({ id, title: `T ${id}`, text: 'Hello there. General Kenobi.', lang: 'en-GB', source: { kind: 'paste' as const }, createdAt: 1, updatedAt: 1, ...extra });
const bytes = (n: number, seed = 1) => Uint8Array.from({ length: n }, (_, i) => (i * 31 + seed) % 256);
const blobOf = (b: Uint8Array, type: string) => new Blob([b as Uint8Array<ArrayBuffer>], { type });
const blobBytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

async function v1Library(docs = 1, recordingsPerDoc = 1) {
  const v1 = await openDB('imitatio', 1, {
    upgrade(d) {
      d.createObjectStore('docs', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt');
      d.createObjectStore('progress', { keyPath: 'docId' });
      d.createObjectStore('recordings', { keyPath: 'key' }).createIndex('docId', 'docId');
      d.createObjectStore('daily', { keyPath: 'date' });
    },
  });
  for (let i = 0; i < docs; i++) {
    await v1.put('docs', doc(`d${i}`));
    await v1.put('progress', { docId: `d${i}`, level: 'sentence', index: i % 7, practiced: [`s${i}`], mode: 'repeat', updatedAt: 1 });
    for (let j = 0; j < recordingsPerDoc; j++) await v1.put('recordings', { key: `d${i}:s${j}`, docId: `d${i}`, segId: `s${j}`, blob: blobOf(bytes(200 + j, i), 'audio/webm'), mime: 'audio/webm', durationMs: 900 + j, createdAt: 1 });
  }
  for (let k = 0; k < 365; k++) await v1.put('daily', { date: `2026-${String(1 + Math.floor(k / 31)).padStart(2, '0')}-${String(1 + (k % 28)).padStart(2, '0')}`, listenMs: k, speakMs: 2 * k, segments: k % 9 });
  return v1;
}

async function libraryWithAudio() {
  await store.saveDoc(doc('d1'));
  await store.saveDoc(doc('a1', { source: { kind: 'audio', fileName: 'talk.mp3' }, clips: [{ id: 'c1', start: 0, end: 1.2 }], media: { mime: 'audio/mpeg', size: 5000 } }));
  await store.saveRecording('d1', 's1', blobOf(bytes(3000, 1), 'audio/webm;codecs=opus'), 1500);
  await store.saveRecording('d1', 's2', blobOf(bytes(2000, 2), 'audio/mp4'), 1100);
  await store.saveMedia({ docId: 'a1', blob: blobOf(bytes(5000, 3), 'audio/mpeg'), mime: 'audio/mpeg', size: 5000, fileName: 'talk.mp3', createdAt: 5 });
  await store.addStats({ listenMs: 1000, plays: 3 }, '2026-12-06');
  await store.putReview(newReviewItem('d1', { id: 's1', text: 'Hello there.' }, 'en-GB', 'needs', '2026-12-06'));
  await store.saveSession({ id: 'sess1', date: '2026-12-06', startedAt: 1, endedAt: 2, docId: 'd1' } as never);
}

const settings = { ...DEFAULT_SETTINGS, theme: 'dark' as const, practice: { ...DEFAULT_SETTINGS.practice, repetitions: 3 } };

describe('lightweight backup (JSON, version 3)', () => {
  it('includes settings and no audio; restoring returns the settings', async () => {
    await libraryWithAudio();
    const b = JSON.parse(JSON.stringify(await store.exportBackup('0.2.0', settings)));
    expect(b.version).toBe(3);
    expect(b.settings.theme).toBe('dark');
    expect(JSON.stringify(b)).not.toMatch(/blob/i);
    await store.deleteEverything();
    const r = await store.importBackup(b);
    expect(r).toMatchObject({ docs: 2, review: 1, sessions: 1 });
    expect(normaliseSettings(r.settings).practice.repetitions).toBe(3);
  });

  it('a failure during restore changes nothing (single transaction)', async () => {
    await store.saveDoc(doc('existing'));
    const b = { app: 'imitatio', version: 3, exportedAt: '', docs: [doc('n1'), doc('n2')], progress: [], daily: [], review: [], sessions: [{ id: 's', date: '2026-01-01' }] };
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...a: Parameters<IDBObjectStore['put']>) {
      if (this.name === 'sessions') throw new DOMException('quota', 'QuotaExceededError');
      return put.apply(this, a);
    });
    await expect(store.importBackup(b)).rejects.toThrow();
    vi.restoreAllMocks();
    expect((await store.listDocs()).map((d) => d.id)).toEqual(['existing']);
  });

  it('settings from a backup are normalised: unknown keys dropped, missing ones defaulted, bad values ignored', () => {
    const s = normaliseSettings({ theme: 'sepia', evil: '<script>', practice: { repetitions: 2 }, voices: 'nope', guided: 42 });
    expect(s.theme).toBe('sepia');
    expect('evil' in s).toBe(false);
    expect(s.practice.repetitions).toBe(2);
    expect(s.practice.wait).toEqual(DEFAULT_SETTINGS.practice.wait);
    expect(s.voices).toEqual({});
    expect(s.guided).toEqual(DEFAULT_SETTINGS.guided);
    expect(normaliseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});

describe('complete backup (ZIP)', () => {
  it('round-trips texts, progress, settings, recordings and imported audio byte for byte', async () => {
    await libraryWithAudio();
    const { blob, manifest } = await exportCompleteBackup({ appVersion: '0.2.0', settings });
    expect(manifest.counts).toEqual({ docs: 2, recordings: 2, media: 1, audioBytes: 10000 });
    const names = Object.keys(unzipSync(await blobBytes(blob))).sort();
    expect(names).toEqual(['audio/imported/00001.mp3', 'audio/recordings/00001.webm', 'audio/recordings/00002.m4a', 'data.json', 'manifest.json']);

    await store.deleteEverything();
    const read = await readCompleteBackup(blob);
    expect(read.damaged).toEqual([]);
    const r = await restoreCompleteBackup(read);
    expect(r).toMatchObject({ docs: 2, review: 1, sessions: 1, recordings: 2, media: 1, orphaned: 0 });
    expect((r.settings as { theme: string }).theme).toBe('dark');
    const rec = await store.getRecording('d1', 's1');
    expect(rec?.durationMs).toBe(1500);
    expect(await blobBytes(rec!.blob)).toEqual(bytes(3000, 1));
    expect(rec!.mime).toBe('audio/webm;codecs=opus');
    const media = await store.getMedia('a1');
    expect(media).toMatchObject({ mime: 'audio/mpeg', size: 5000, fileName: 'talk.mp3' });
    expect(await blobBytes(media!.blob)).toEqual(bytes(5000, 3));
    expect((await store.getDoc('a1'))?.clips).toHaveLength(1);
  });

  it('restoring the same backup twice creates no duplicates and does not double statistics', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    const read = await readCompleteBackup(blob);
    await restoreCompleteBackup(read);
    await restoreCompleteBackup(read);
    expect(await store.countRecordings()).toBe(2);
    expect((await store.listDocs()).length).toBe(2);
    expect((await store.listStats())[0]).toMatchObject({ listenMs: 1000, plays: 3 });
  });

  it('detects a damaged audio file by its checksum, skips it and restores the rest', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    const files = unzipSync(await blobBytes(blob));
    files['audio/recordings/00001.webm'][10] ^= 0xff;
    const tampered = new Blob([zipSync(files) as Uint8Array<ArrayBuffer>]);
    await store.deleteEverything();
    const read = await readCompleteBackup(tampered);
    expect(read.damaged).toEqual(['audio/recordings/00001.webm']);
    const r = await restoreCompleteBackup(read);
    expect(r.recordings).toBe(1);
    expect(await store.getRecording('d1', 's1')).toBeUndefined();
    expect(await store.getRecording('d1', 's2')).toBeDefined();
  });

  it('refuses truncated, foreign, newer and manifest-less files without changing anything', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    const before = await store.countRecordings();
    await expect(readCompleteBackup(blob.slice(0, Math.floor(blob.size / 2)))).rejects.toThrow('damaged');
    await expect(readCompleteBackup(new Blob(['hello']))).rejects.toThrow();
    const files = unzipSync(await blobBytes(blob));
    const m = JSON.parse(strFromU8(files['manifest.json']));
    const newer = zipSync({ ...files, 'manifest.json': strToU8(JSON.stringify({ ...m, formatVersion: 2 })) });
    await expect(readCompleteBackup(new Blob([newer as Uint8Array<ArrayBuffer>]))).rejects.toThrow('newer version');
    const { 'manifest.json': _m, ...rest } = files;
    await expect(readCompleteBackup(new Blob([zipSync(rest) as Uint8Array<ArrayBuffer>]))).rejects.toThrow('damaged');
    const badData = zipSync({ ...files, 'data.json': strToU8('{"app":"imitatio"}') });
    await expect(readCompleteBackup(new Blob([badData as Uint8Array<ArrayBuffer>]))).rejects.toThrow('damaged');
    expect(await store.countRecordings()).toBe(before);
  });

  it('an interrupted restore (storage refuses audio) changes nothing; restoring without audio then works', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    await store.deleteEverything();
    const read = await readCompleteBackup(blob);
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...a: Parameters<IDBObjectStore['put']>) {
      if (this.name === 'media') throw new DOMException('BlobURLs are not yet supported', 'DataCloneError');
      return put.apply(this, a);
    });
    await expect(restoreCompleteBackup(read)).rejects.toThrow();
    expect(await store.listDocs()).toEqual([]);
    expect(await store.countRecordings()).toBe(0);
    const r = await restoreCompleteBackup(read, { audio: false });
    vi.restoreAllMocks();
    expect(r).toMatchObject({ docs: 2, recordings: 0, media: 0 });
    expect(await store.countRecordings()).toBe(0);
  });

  it('refuses to start when the device reports too little free space', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    await store.deleteEverything();
    vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 10_000, usage: 9_000 }) } });
    try {
      await expect(restoreCompleteBackup(await readCompleteBackup(blob))).rejects.toBeInstanceOf(NotEnoughSpaceError);
      expect(await store.listDocs()).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('skips audio whose text is neither in the backup nor on this device', async () => {
    await libraryWithAudio();
    const { blob } = await exportCompleteBackup();
    const files = unzipSync(await blobBytes(blob));
    const data = JSON.parse(strFromU8(files['data.json']));
    data.docs = data.docs.filter((d: { id: string }) => d.id !== 'a1');
    const dataBytes = strToU8(JSON.stringify(data));
    const m = JSON.parse(strFromU8(files['manifest.json']));
    m.dataSha256 = await sha256(dataBytes);
    const z = zipSync({ ...files, 'data.json': dataBytes, 'manifest.json': strToU8(JSON.stringify(m)) });
    await store.deleteEverything();
    const r = await restoreCompleteBackup(await readCompleteBackup(new Blob([z as Uint8Array<ArrayBuffer>])));
    expect(r).toMatchObject({ docs: 1, recordings: 2, media: 0, orphaned: 1 });
  });
});

describe('library made by Imitatio 0.1 (database version 1)', () => {
  it('is detected without being opened, and is read at its own version without upgrading it', async () => {
    (await v1Library(3, 2)).close();
    expect(await olderLibraryVersion()).toBe(1);
    const old = await openOlderLibrary(1);
    const b = await exportOlderLibrary(old);
    expect(b).toMatchObject({ app: 'imitatio', version: 1 });
    expect(b.docs).toHaveLength(3);
    expect(b.daily).toHaveLength(new Set(b.daily.map((x) => x.date)).size);
    expect(await countOlderRecordings(old)).toBe(6);
    old.close();
    const again = await openDB('imitatio');
    expect(again.version).toBe(1);
    expect([...again.objectStoreNames].sort()).toEqual(['daily', 'docs', 'progress', 'recordings']);
    again.close();
  });

  it('reports nothing for a new device or a current library, and never creates a database', async () => {
    expect(await olderLibraryVersion()).toBeNull();
    expect(await indexedDB.databases()).toEqual([]);
    await store.db();
    expect(await olderLibraryVersion()).toBeNull();
  });

  it('a complete backup of the 0.1 library restores into the upgraded library with recordings', async () => {
    const v1 = await v1Library(2, 2);
    const { blob, manifest } = await exportCompleteBackup({ source: v1, appVersion: '0.1' });
    expect(manifest.dataVersion).toBe(1);
    expect(manifest.counts.recordings).toBe(4);
    v1.close();
    await indexedDB.deleteDatabase('imitatio');
    const r = await restoreCompleteBackup(await readCompleteBackup(blob));
    expect(r).toMatchObject({ docs: 2, recordings: 4 });
    expect(await blobBytes((await store.getRecording('d1', 's1'))!.blob)).toEqual(bytes(201, 1));
  });
});

describe('migration from version 1 with realistic data', () => {
  it('keeps 60 texts, their progress, 240 recordings and a year of statistics', async () => {
    (await v1Library(60, 4)).close();
    const d = await store.db();
    expect(d.version).toBe(2);
    expect((await store.listDocs()).length).toBe(60);
    expect((await store.listProgress()).length).toBe(60);
    expect(await store.countRecordings()).toBe(240);
    expect(await blobBytes((await store.getRecording('d59', 's3'))!.blob)).toEqual(bytes(203, 59));
    expect((await store.listStats()).length).toBeGreaterThan(300);
  });

  it('a migration that fails part-way leaves the version-1 library intact, and a later attempt succeeds', async () => {
    (await v1Library(5, 1)).close();
    const create = IDBDatabase.prototype.createObjectStore;
    const spy = vi.spyOn(IDBDatabase.prototype, 'createObjectStore').mockImplementation(function (this: IDBDatabase, ...a: Parameters<IDBDatabase['createObjectStore']>) {
      if (a[0] === 'sessions') throw new DOMException('disk full', 'QuotaExceededError');
      return create.apply(this, a);
    });
    await expect(store.db()).rejects.toThrow();
    spy.mockRestore();
    const check = await openDB('imitatio');
    expect(check.version).toBe(1);
    expect([...check.objectStoreNames].sort()).toEqual(['daily', 'docs', 'progress', 'recordings']);
    expect(await check.count('docs')).toBe(5);
    check.close();
    const d = await store.db(); // the failed open was not cached
    expect(d.version).toBe(2);
    expect((await store.listDocs()).length).toBe(5);
    expect(await store.countRecordings()).toBe(5);
  });
});
