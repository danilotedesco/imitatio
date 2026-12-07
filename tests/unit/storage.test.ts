import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as store from '../../src/storage/db';
import { newReviewItem } from '../../src/core/review';

/** Uses fake-indexeddb (an in-memory implementation of the IndexedDB API), not a real browser database. */
beforeEach(() => {
  (globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  store._resetDbForTests();
});

const doc = { id: 'd1', title: 'T', text: 'Hello there. General Kenobi.', lang: 'en-GB', source: { kind: 'paste' as const }, createdAt: 1, updatedAt: 1 };

describe('database migration', () => {
  it('upgrades a version-1 database without losing documents, progress, recordings or statistics', async () => {
    const v1 = await openDB('imitatio', 1, {
      upgrade(d) {
        d.createObjectStore('docs', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt');
        d.createObjectStore('progress', { keyPath: 'docId' });
        d.createObjectStore('recordings', { keyPath: 'key' }).createIndex('docId', 'docId');
        d.createObjectStore('daily', { keyPath: 'date' });
      },
    });
    await v1.put('docs', doc);
    await v1.put('progress', { docId: 'd1', level: 'sentence', index: 1, practiced: ['x'], mode: 'repeat', updatedAt: 1 });
    await v1.put('recordings', { key: 'd1:x', docId: 'd1', segId: 'x', blob: new Blob(['a']), mime: 'audio/webm', durationMs: 900, createdAt: 1 });
    await v1.put('daily', { date: '2026-12-01', listenMs: 1000, speakMs: 2000, segments: 3 });
    v1.close();

    const d = await store.db();
    expect(d.version).toBe(2);
    expect([...d.objectStoreNames].sort()).toEqual(['daily', 'docs', 'media', 'progress', 'recordings', 'review', 'sessions']);
    expect(await store.getDoc('d1')).toEqual(doc);
    expect((await store.getProgress('d1'))?.index).toBe(1);
    expect((await store.getRecording('d1', 'x'))?.durationMs).toBe(900);
    // Old daily records lack the new fields; adding stats fills them without losing old values.
    await store.addStats({ plays: 2 }, '2026-12-01');
    expect((await store.listStats())[0]).toEqual({ date: '2026-12-01', listenMs: 1000, speakMs: 2000, segments: 3, plays: 2, recordedMs: 0, reviews: 0 });
  });

  it('creates a fresh version-2 database', async () => {
    const d = await store.db();
    expect(d.objectStoreNames.contains('review')).toBe(true);
  });
});

describe('upgrade blocked by another tab', () => {
  it('reports when an older open tab blocks the upgrade, then completes once that tab closes', async () => {
    const v1 = await openDB('imitatio', 1, {
      upgrade(d) {
        d.createObjectStore('docs', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt');
        d.createObjectStore('progress', { keyPath: 'docId' });
        d.createObjectStore('recordings', { keyPath: 'key' }).createIndex('docId', 'docId');
        d.createObjectStore('daily', { keyPath: 'date' });
      },
    });
    await v1.put('docs', doc);
    let notified = 0;
    const off = store.onDatabaseBlocked(() => notified++);
    const listing = store.listDocs(); // v0.1 tab still open, without a "versionchange" handler
    // Wait for the "blocked" event instead of a fixed delay, which could be too short on a busy machine.
    await vi.waitFor(() => expect(store.isDatabaseBlocked()).toBe(true), { timeout: 2000, interval: 5 });
    v1.close(); // the learner closes the old tab
    expect((await listing).map((d) => d.id)).toEqual(['d1']);
    expect(store.isDatabaseBlocked()).toBe(false);
    expect(notified).toBe(2);
    off();
  });
});

describe('statistics', () => {
  it('accumulates and ignores negative deltas', async () => {
    await store.addStats({ listenMs: 100, segments: 1 }, '2026-12-06');
    await store.addStats({ listenMs: 50, speakMs: -999 }, '2026-12-06');
    expect((await store.listStats())[0]).toMatchObject({ listenMs: 150, speakMs: 0, segments: 1 });
  });
});

describe('deleting', () => {
  it('deleting a document removes its progress, recordings, marked segments and audio', async () => {
    await store.saveDoc(doc);
    await store.saveProgress({ docId: 'd1', level: 'sentence', index: 0, practiced: [], mode: 'repeat', updatedAt: 1 });
    await store.saveRecording('d1', 'x', new Blob(['a']), 10);
    await store.putReview(newReviewItem('d1', { id: 'x', text: 'Hello there.' }, 'en-GB', 'needs', '2026-12-06'));
    await store.saveMedia({ docId: 'd1', blob: new Blob(['a']), mime: 'audio/mpeg', size: 1, createdAt: 1 });
    await store.deleteDoc('d1');
    expect(await store.getDoc('d1')).toBeUndefined();
    expect(await store.getProgress('d1')).toBeUndefined();
    expect(await store.countRecordings('d1')).toBe(0);
    expect(await store.listReview('d1')).toEqual([]);
    expect(await store.getMedia('d1')).toBeUndefined();
  });

  it('delete everything clears every store', async () => {
    await store.saveDoc(doc);
    await store.saveSession({ id: 's', docId: 'd1', startedAt: 1, endedAt: 2, date: '2026-12-06', modes: ['repeat'], activeMs: 5000, listenMs: 0, speakOpportunityMs: 0, recordedMs: 0, plays: 1, segmentsCompleted: 0, reviewsRated: 0, settings: { rate: 1, level: 'sentence', repetitions: 1, waitMode: 'fixed', multiplier: 1, prepSeconds: 0, minSeconds: 0, maxSeconds: 1, fixedSeconds: 1, record: false, hideText: false }, appVersion: 't' });
    await store.deleteEverything();
    expect(await store.listDocs()).toEqual([]);
    expect(await store.listSessions()).toEqual([]);
  });
});

describe('backup and restore', () => {
  it('round-trips documents, progress, statistics, marked segments and sessions; restoring twice does not double-count', async () => {
    await store.saveDoc(doc);
    await store.addStats({ listenMs: 1000, plays: 3 }, '2026-12-06');
    await store.putReview(newReviewItem('d1', { id: 'x', text: 'Hello there.' }, 'en-GB', 'needs', '2026-12-06'));
    const backup = JSON.parse(JSON.stringify(await store.exportBackup('0.2.0')));
    expect(backup.version).toBe(3);
    expect(JSON.stringify(backup)).not.toContain('blob');
    await store.deleteEverything();
    expect(await store.importBackup(backup)).toEqual({ docs: 1, review: 1, sessions: 0 });
    await store.importBackup(backup);
    expect((await store.listStats())[0]).toMatchObject({ listenMs: 1000, plays: 3 });
    expect((await store.listReview()).length).toBe(1);
  });

  it('restores a version-1 backup', async () => {
    const v1 = { app: 'imitatio', version: 1, exportedAt: '', docs: [doc], progress: [], daily: [{ date: '2026-01-01', listenMs: 5, speakMs: 6, segments: 7 }] };
    expect((await store.importBackup(v1)).docs).toBe(1);
    expect((await store.listStats())[0]).toMatchObject({ listenMs: 5, speakMs: 6, segments: 7, plays: 0 });
  });

  it('rejects foreign, newer or malformed files and skips invalid entries', async () => {
    await expect(store.importBackup({ hello: 1 })).rejects.toThrow('not an Imitatio backup');
    await expect(store.importBackup(null)).rejects.toThrow('not an Imitatio backup');
    await expect(store.importBackup({ app: 'imitatio', version: 99, docs: [] })).rejects.toThrow('newer version');
    const r = await store.importBackup({ app: 'imitatio', version: 2, docs: [doc, { id: 3 }, null, { id: 'x', text: 'no lang' }], progress: [null], daily: [{ nodate: 1 }] });
    expect(r.docs).toBe(1);
  });
});
