import { Unzip, UnzipInflate, Zip, ZipDeflate, ZipPassThrough, strFromU8, strToU8 } from 'fflate';
import type { IDBPDatabase } from 'idb';
import type { RecordingEntry } from '../core/types';
import { abortQuietly, db, DATA_STORES, validateBackup, writeBackupData, type Backup, type BackupTx, type ImitatioDB, type MediaEntry, type RestoreCounts } from './db';

/**
 * Complete backup: one ZIP file containing
 *   data.json        the lightweight backup (same format as the JSON backup)
 *   audio/…          every recording and imported audio file, unchanged
 *   manifest.json    format, versions, and for every file its role, size and SHA-256
 *
 * Audio is stored without compression (it is already compressed). The ZIP is
 * written and read in pieces so the whole archive is never one contiguous
 * buffer, but browsers still hold it in memory or temporary storage while it
 * is built: see the size estimate shown before exporting.
 *
 * Restoring checks every file against the manifest, refuses to start if the
 * device reports too little free space, and writes everything in one
 * IndexedDB transaction, so an interrupted or failed restore changes nothing.
 * If the browser refuses audio (Safari private browsing), the caller can retry
 * with { audio: false } to restore texts and progress only.
 */

export const COMPLETE_FORMAT = 'imitatio-complete-backup';
export const COMPLETE_FORMAT_VERSION = 1;

export interface ManifestFile {
  path: string;
  kind: 'recording' | 'media';
  docId: string;
  /** Recordings: the segment the take belongs to. */
  segId?: string;
  mime: string;
  size: number;
  sha256: string;
  createdAt: number;
  durationMs?: number;
  fileName?: string;
}

export interface Manifest {
  format: typeof COMPLETE_FORMAT;
  formatVersion: number;
  app: 'imitatio';
  appVersion?: string;
  exportedAt: string;
  /** Version of the data.json backup inside. */
  dataVersion: number;
  dataSha256: string;
  counts: { docs: number; recordings: number; media: number; audioBytes: number };
  files: ManifestFile[];
}

export async function sha256(bytes: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>));
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
}

function ext(mime: string) {
  const m = mime.toLowerCase();
  if (m.includes('webm')) return 'webm';
  if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
  if (m.includes('ogg') || m.includes('opus')) return 'ogg';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('wav')) return 'wav';
  if (m.includes('flac')) return 'flac';
  return 'bin';
}

type AnyDb = IDBPDatabase<ImitatioDB> | IDBPDatabase<unknown>;

/** Reads a store if this database has it (an older-version database may not). */
async function all<T>(d: AnyDb, store: string): Promise<T[]> {
  return (d.objectStoreNames as DOMStringList).contains(store) ? ((await (d as IDBPDatabase<unknown>).getAll(store as never)) as T[]) : [];
}

/** Size of the audio a complete backup would contain, for the estimate shown before exporting. */
export async function audioBytes(d?: AnyDb): Promise<{ files: number; bytes: number }> {
  const h = d ?? (await db());
  const rec = await all<RecordingEntry>(h, 'recordings');
  const media = await all<MediaEntry>(h, 'media');
  return { files: rec.length + media.length, bytes: [...rec, ...media].reduce((n, x) => n + (x.blob?.size ?? 0), 0) };
}

/**
 * Builds a complete backup. `source` defaults to the current library; the
 * pre-upgrade screen passes the version-1 database instead.
 */
export async function exportCompleteBackup(opts: { appVersion?: string; settings?: unknown; source?: AnyDb; onProgress?: (done: number, total: number) => void } = {}): Promise<{ blob: Blob; manifest: Manifest }> {
  const d = opts.source ?? (await db());
  const data: Backup = {
    app: 'imitatio',
    version: d.objectStoreNames.contains('review') ? 3 : 1,
    exportedAt: new Date().toISOString(),
    appVersion: opts.appVersion,
    docs: await all(d, 'docs'),
    progress: await all(d, 'progress'),
    daily: await all(d, 'daily'),
    ...(d.objectStoreNames.contains('review') ? { review: await all(d, 'review'), sessions: await all(d, 'sessions') } : {}),
    ...(opts.settings !== undefined && d.objectStoreNames.contains('review') ? { settings: opts.settings } : {}),
  };
  const recordings = await all<RecordingEntry>(d, 'recordings');
  const media = await all<MediaEntry>(d, 'media');

  let blob = new Blob([], { type: 'application/zip' });
  let pending: Uint8Array[] = [];
  let pendingBytes = 0;
  let zipError: Error | null = null;
  let finished = false;
  // Fold finished chunks into a Blob every few megabytes so the browser can keep them out of the JS heap.
  const flush = () => {
    if (!pending.length) return;
    blob = new Blob([blob, ...(pending as Uint8Array<ArrayBuffer>[])], { type: 'application/zip' });
    pending = [];
    pendingBytes = 0;
  };
  const zip = new Zip((err, chunk, final) => {
    if (err) {
      zipError = err;
      return;
    }
    pending.push(chunk);
    pendingBytes += chunk.length;
    if (pendingBytes > 8 * 1024 * 1024) flush();
    if (final) finished = true;
  });
  const addFile = (path: string, bytes: Uint8Array, compress: boolean) => {
    const f = compress ? new ZipDeflate(path, { level: 6 }) : new ZipPassThrough(path);
    zip.add(f);
    f.push(bytes, true);
    if (zipError) throw zipError;
  };

  const dataBytes = strToU8(JSON.stringify(data));
  addFile('data.json', dataBytes, true);

  const files: ManifestFile[] = [];
  const total = recordings.length + media.length;
  let done = 0;
  let n = 0;
  let totalAudio = 0;
  for (const r of recordings) {
    if (!(r.blob instanceof Blob)) continue;
    const bytes = new Uint8Array(await r.blob.arrayBuffer());
    const mime = r.mime || r.blob.type || 'application/octet-stream';
    const path = `audio/recordings/${String(++n).padStart(5, '0')}.${ext(mime)}`;
    files.push({ path, kind: 'recording', docId: r.docId, segId: r.segId, mime, size: bytes.length, sha256: await sha256(bytes), createdAt: r.createdAt, durationMs: r.durationMs });
    addFile(path, bytes, false);
    totalAudio += bytes.length;
    opts.onProgress?.(++done, total);
  }
  n = 0;
  for (const m of media) {
    if (!(m.blob instanceof Blob)) continue;
    const bytes = new Uint8Array(await m.blob.arrayBuffer());
    const mime = m.mime || m.blob.type || 'application/octet-stream';
    const path = `audio/imported/${String(++n).padStart(5, '0')}.${ext(mime)}`;
    files.push({ path, kind: 'media', docId: m.docId, mime, size: bytes.length, sha256: await sha256(bytes), createdAt: m.createdAt, fileName: m.fileName });
    addFile(path, bytes, false);
    totalAudio += bytes.length;
    opts.onProgress?.(++done, total);
  }

  const manifest: Manifest = {
    format: COMPLETE_FORMAT,
    formatVersion: COMPLETE_FORMAT_VERSION,
    app: 'imitatio',
    appVersion: opts.appVersion,
    exportedAt: data.exportedAt,
    dataVersion: data.version,
    dataSha256: await sha256(dataBytes),
    counts: { docs: data.docs.length, recordings: files.filter((f) => f.kind === 'recording').length, media: files.filter((f) => f.kind === 'media').length, audioBytes: totalAudio },
    files,
  };
  addFile('manifest.json', strToU8(JSON.stringify(manifest, null, 1)), true);
  zip.end();
  if (zipError) throw zipError;
  if (!finished) throw new Error('The backup file could not be completed.');
  flush();
  return { blob, manifest };
}

export interface ReadBackup {
  manifest: Manifest;
  data: Backup;
  /** Files that passed the size and checksum check. */
  audio: { file: ManifestFile; blob: Blob }[];
  /** Files listed in the manifest but missing or damaged in the archive. */
  damaged: string[];
}

const DAMAGED = 'This file is damaged or is not a complete Imitatio backup.';

/** Unpacks and checks a complete backup without changing anything on the device. */
export async function readCompleteBackup(file: Blob): Promise<ReadBackup> {
  const entries = new Map<string, Uint8Array[]>();
  let unzipError: unknown = null;
  const uz = new Unzip((f) => {
    const chunks: Uint8Array[] = [];
    entries.set(f.name, chunks);
    f.ondata = (err, d) => {
      if (err) unzipError = err;
      else chunks.push(d);
    };
    f.start();
  });
  uz.register(UnzipInflate);
  try {
    const reader = file.stream().getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      uz.push(value);
      if (unzipError) throw unzipError;
    }
    uz.push(new Uint8Array(0), true);
  } catch {
    throw new Error(DAMAGED);
  }
  if (unzipError) throw new Error(DAMAGED);

  const join = (name: string): Uint8Array | null => {
    const parts = entries.get(name);
    if (!parts) return null;
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  };

  const mBytes = join('manifest.json');
  if (!mBytes) throw new Error(DAMAGED);
  let manifest: Manifest;
  try {
    manifest = JSON.parse(strFromU8(mBytes)) as Manifest;
  } catch {
    throw new Error(DAMAGED);
  }
  if (manifest?.format !== COMPLETE_FORMAT || manifest.app !== 'imitatio' || !Array.isArray(manifest.files)) throw new Error('This file is not an Imitatio backup.');
  if (typeof manifest.formatVersion !== 'number' || manifest.formatVersion > COMPLETE_FORMAT_VERSION) throw new Error('This backup was made by a newer version of Imitatio. Update the app first.');

  const dBytes = join('data.json');
  if (!dBytes || (await sha256(dBytes)) !== manifest.dataSha256) throw new Error(DAMAGED);
  let raw: unknown;
  try {
    raw = JSON.parse(strFromU8(dBytes));
  } catch {
    throw new Error(DAMAGED);
  }
  const data = validateBackup(raw);

  const audio: ReadBackup['audio'] = [];
  const damaged: string[] = [];
  for (const f of manifest.files) {
    const ok = f && typeof f.path === 'string' && (f.kind === 'recording' || f.kind === 'media') && typeof f.docId === 'string' && (f.kind === 'media' || typeof f.segId === 'string');
    const bytes = ok ? join(f.path) : null;
    if (!ok || !bytes || bytes.length !== f.size || (await sha256(bytes)) !== f.sha256) {
      damaged.push(typeof f?.path === 'string' ? f.path : '(unnamed)');
      continue;
    }
    entries.delete(f.path);
    audio.push({ file: f, blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: f.mime }) });
  }
  return { manifest, data, audio, damaged };
}

export interface CompleteRestoreResult extends RestoreCounts {
  recordings: number;
  media: number;
  /** Audio files skipped because their text is neither in the backup nor on this device. */
  orphaned: number;
  damaged: string[];
}

export class NotEnoughSpaceError extends Error {}

/**
 * Restores a checked backup in one transaction. With { audio: false } only the
 * texts, progress, history and settings are restored.
 */
export async function restoreCompleteBackup(b: ReadBackup, opts: { audio?: boolean } = {}): Promise<CompleteRestoreResult> {
  const withAudio = opts.audio !== false;
  const needed = withAudio ? b.audio.reduce((n, a) => n + a.file.size, 0) : 0;
  if (needed && typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    const est = await navigator.storage.estimate().catch(() => null);
    if (est?.quota != null && est.usage != null && est.quota - est.usage < needed * 1.1) {
      throw new NotEnoughSpaceError(`Not enough free space for this backup's audio (${Math.ceil(needed / 1048576)} MB needed). Free some space, or restore without audio.`);
    }
  }
  const d = await db();
  const existing = new Set(await d.getAllKeys('docs'));
  const stores = withAudio ? [...DATA_STORES, 'recordings' as const, 'media' as const] : [...DATA_STORES];
  const tx = d.transaction(stores, 'readwrite') as unknown as BackupTx;
  let counts: Awaited<ReturnType<typeof writeBackupData>>;
  let recordings = 0;
  let media = 0;
  let orphaned = 0;
  try {
    counts = await writeBackupData(tx, b.data);
    if (withAudio) {
      for (const { file: f, blob } of b.audio) {
        if (!counts.docIds.has(f.docId) && !existing.has(f.docId)) {
          orphaned++;
          continue;
        }
        if (f.kind === 'recording') {
          await tx.objectStore('recordings').put({ key: `${f.docId}:${f.segId}`, docId: f.docId, segId: f.segId!, blob, mime: f.mime, durationMs: Number(f.durationMs) || 0, createdAt: Number(f.createdAt) || Date.now() });
          recordings++;
        } else {
          await tx.objectStore('media').put({ docId: f.docId, blob, mime: f.mime, size: f.size, fileName: f.fileName, createdAt: Number(f.createdAt) || Date.now() });
          media++;
        }
      }
    }
    await tx.done;
  } catch (e) {
    abortQuietly(tx);
    await tx.done.catch(() => undefined);
    throw e;
  }
  const { docIds: _ids, ...rest } = counts;
  return { ...rest, recordings, media, orphaned, damaged: b.damaged };
}
