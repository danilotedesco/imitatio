import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it } from 'vitest';
import * as store from '../../src/storage/db';
import { exportCompleteBackup, readCompleteBackup, restoreCompleteBackup } from '../../src/storage/completeBackup';
import { DEFAULT_SETTINGS, normaliseSettings } from '../../src/settings';
import type { ImitatioDoc } from '../../src/core/types';

/** fake-indexeddb: an in-memory implementation of IndexedDB, not a browser database. */
beforeEach(() => {
  (globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  store._resetDbForTests();
});

const bilingual = (id = 'b1'): ImitatioDoc => ({
  id,
  title: 'Le marché',
  text: 'Je vais au marché. Nous achetons du pain.',
  lang: 'fr-FR',
  source: { kind: 'paste' },
  translation: { lang: 'en-GB', text: 'I go to the market. We buy bread.', alignment: { key: 'k', beads: [[1, 1], [1, 1]], updatedAt: 5 } },
  createdAt: 1,
  updatedAt: 1,
});
const mono = (id = 'm1'): ImitatioDoc => ({ id, title: 'Mono', text: 'Hello there.', lang: 'en-GB', source: { kind: 'paste' }, createdAt: 1, updatedAt: 1 });

describe('storing bilingual documents', () => {
  it('keeps the translation and its corrected alignment in IndexedDB', async () => {
    await store.saveDoc(bilingual());
    expect((await store.getDoc('b1'))!.translation).toEqual(bilingual().translation);
  });
  it('no database version change was needed: version 2 stores the new field', () => {
    expect(store.DB_VERSION).toBe(2);
  });
  it('a document from 0.2 (no translation) loads unchanged', async () => {
    const v2 = await openDB('imitatio', 2, {
      upgrade(d) {
        d.createObjectStore('docs', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt');
        d.createObjectStore('progress', { keyPath: 'docId' });
        d.createObjectStore('recordings', { keyPath: 'key' }).createIndex('docId', 'docId');
        d.createObjectStore('daily', { keyPath: 'date' });
        const r = d.createObjectStore('review', { keyPath: 'key' });
        r.createIndex('docId', 'docId');
        r.createIndex('due', 'due');
        const s = d.createObjectStore('sessions', { keyPath: 'id' });
        s.createIndex('date', 'date');
        s.createIndex('docId', 'docId');
        d.createObjectStore('media', { keyPath: 'docId' });
      },
    });
    await v2.put('docs', mono());
    v2.close();
    expect(await store.getDoc('m1')).toEqual(mono());
  });
});

describe('backups with translations', () => {
  it('a backup without audio carries the translation; restoring it brings it back', async () => {
    await store.saveDoc(bilingual());
    await store.saveDoc(mono());
    const b = JSON.parse(JSON.stringify(await store.exportBackup('0.3.0')));
    expect(b.version).toBe(3);
    await store.deleteEverything();
    expect(await store.importBackup(b)).toMatchObject({ docs: 2 });
    expect((await store.getDoc('b1'))!.translation).toEqual(bilingual().translation);
    expect((await store.getDoc('m1'))!.translation).toBeUndefined();
  });
  it('a complete backup (ZIP) carries the translation', async () => {
    await store.saveDoc(bilingual());
    const { blob } = await exportCompleteBackup({ appVersion: '0.3.0' });
    await store.deleteEverything();
    const read = await readCompleteBackup(blob);
    await restoreCompleteBackup(read);
    expect((await store.getDoc('b1'))!.translation!.text).toBe('I go to the market. We buy bread.');
  });
  it('older backups (formats 1 and 2) restore as monolingual documents', async () => {
    for (const version of [1, 2] as const) {
      await store.deleteEverything();
      await store.importBackup({ app: 'imitatio', version, exportedAt: '', docs: [mono(`v${version}`)], progress: [], daily: [] });
      expect((await store.getDoc(`v${version}`))!.translation).toBeUndefined();
    }
  });
  it('a damaged translation is dropped without losing the document', async () => {
    const bad = [
      { ...mono('x1'), translation: 'not an object' },
      { ...mono('x2'), translation: { lang: 'en', text: 42 } },
      { ...mono('x3'), translation: { lang: 'en', text: '   ' } },
      { ...mono('x4'), translation: { lang: 'en', text: 'Ok.', alignment: { key: 'k', beads: [[1, 'x']] } } },
    ];
    const counts = await store.importBackup({ app: 'imitatio', version: 3, exportedAt: '', docs: bad, progress: [], daily: [] });
    // The caller is told, so the learner can be warned (Settings shows it).
    expect(counts).toMatchObject({ docs: 4, droppedTranslations: 3, droppedAlignments: 1 });
    for (const id of ['x1', 'x2', 'x3']) {
      const d = (await store.getDoc(id))!;
      expect(d.title).toBe('Mono');
      expect(d.translation).toBeUndefined();
    }
    // A valid translation with a damaged alignment keeps the translation, not the alignment.
    expect((await store.getDoc('x4'))!.translation).toEqual({ lang: 'en', text: 'Ok.' });
  });
  it('a complete backup (ZIP) reports damaged translations too', async () => {
    await store.saveDoc({ ...mono('z1'), translation: { lang: 'en', text: 42 } } as unknown as ImitatioDoc);
    const { blob } = await exportCompleteBackup({ appVersion: '0.3.0' });
    await store.deleteEverything();
    const r = await restoreCompleteBackup(await readCompleteBackup(blob));
    expect(r.droppedTranslations).toBe(1);
    expect((await store.getDoc('z1'))!.title).toBe('Mono');
  });
  it('sentence ids, confirmed rows and "one sentence per line" survive a backup', async () => {
    const doc = bilingual('b2');
    doc.translation = { ...doc.translation!, split: 'lines', alignment: { ...doc.translation!.alignment!, targetIds: ['a', 'b'], refIds: ['c', 'd'], checked: [true, false] } };
    await store.saveDoc(doc);
    const b = JSON.parse(JSON.stringify(await store.exportBackup('0.3.0')));
    await store.deleteEverything();
    await store.importBackup(b);
    expect((await store.getDoc('b2'))!.translation).toEqual(doc.translation);
  });
  it('damaged sentence ids or confirmations are dropped on their own; the corrected rows are kept', () => {
    const t = store.sanitiseTranslation({ lang: 'en', text: 'A. B.', alignment: { key: 'k', beads: [[1, 1], [1, 1]], updatedAt: 1, targetIds: ['a'], refIds: ['c', 'd'], checked: [true] } });
    expect(t!.alignment).toEqual({ key: 'k', beads: [[1, 1], [1, 1]], updatedAt: 1 });
  });
  it('deleting a bilingual document removes it completely', async () => {
    await store.saveDoc(bilingual());
    await store.deleteDoc('b1');
    expect(await store.getDoc('b1')).toBeUndefined();
  });
});

describe('settings', () => {
  it('older settings gain "show translations" switched on; a stored choice is kept', () => {
    expect(DEFAULT_SETTINGS.showTranslation).toBe(true);
    expect(normaliseSettings({ theme: 'dark' }).showTranslation).toBe(true);
    expect(normaliseSettings({ showTranslation: false }).showTranslation).toBe(false);
  });
  it('immersion hides the translation until the learner chooses; layout defaults to beside the text', () => {
    expect(DEFAULT_SETTINGS.immersionTranslation).toBeNull();
    expect(normaliseSettings({}).immersionTranslation).toBeNull();
    expect(normaliseSettings({ immersionTranslation: true }).immersionTranslation).toBe(true);
    expect(normaliseSettings({ immersionTranslation: 'yes' }).immersionTranslation).toBeNull();
    expect(normaliseSettings({}).translationLayout).toBe('side');
    expect(normaliseSettings({ translationLayout: 'stacked' }).translationLayout).toBe('stacked');
    expect(normaliseSettings({ translationLayout: 'diagonal' }).translationLayout).toBe('side');
  });
});
