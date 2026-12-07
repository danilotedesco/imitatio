import { useEffect, useState } from 'react';
import type { IDBPDatabase } from 'idb';
import { countOlderRecordings, exportOlderLibrary, openOlderLibrary } from '../../storage/legacy';
import { Logo } from '../components/Icon';
import { downloadBlob, formatMB, today } from '../download';

/**
 * Shown once, before the library made by Imitatio 0.1 is upgraded. Nothing is
 * changed until the learner chooses "Continue". The backups are read from the
 * library at its current version.
 */
export function UpgradeGate({ fromVersion, onContinue }: { fromVersion: number; onContinue: () => void }) {
  const [old, setOld] = useState<IDBPDatabase<unknown> | null>(null);
  const [recordings, setRecordings] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let d: IDBPDatabase<unknown> | null = null;
    openOlderLibrary(fromVersion)
      .then(async (x) => {
        d = x;
        setOld(x);
        setRecordings(await countOlderRecordings(x));
      })
      .catch(() => setFailed(true));
    return () => d?.close();
  }, [fromVersion]);

  async function saveLight() {
    if (!old) return;
    const b = await exportOlderLibrary(old);
    downloadBlob(`imitatio-0.1-backup-${today()}.json`, new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }));
    setMsg({ kind: 'ok', text: `Saved ${b.docs.length} texts with progress and statistics. Imitatio 0.1 and 0.2 can both restore this file.` });
  }

  async function saveComplete() {
    if (!old) return;
    setBusy(true);
    try {
      const { exportCompleteBackup } = await import('../../storage/completeBackup');
      const { blob, manifest } = await exportCompleteBackup({ source: old, appVersion: '0.1' });
      downloadBlob(`imitatio-0.1-complete-backup-${today()}.zip`, blob);
      setMsg({ kind: 'ok', text: `Saved ${manifest.counts.docs} texts and ${manifest.counts.recordings} recordings (${formatMB(blob.size)}). Imitatio 0.2 or later can restore this file.` });
    } catch (e) {
      setMsg({ kind: 'error', text: `The backup with recordings could not be made: ${(e as Error).message}. The backup without recordings still works.` });
    } finally {
      setBusy(false);
    }
  }

  function proceed() {
    old?.close();
    onContinue();
  }

  return (
    <main id="main" className="upgrade-gate">
      <div className="page fade-in" style={{ maxWidth: 620, padding: '32px 16px' }}>
        <Logo />
        <h1>Imitatio has been updated</h1>
        <p>
          This version stores your library in a new format. Your texts, progress and recordings stay on this device and are kept. <strong>After the update, the previous version of Imitatio cannot open this library.</strong>
        </p>
        <p>Before you continue, we recommend saving a backup of your library as it is now.</p>
        {failed ? (
          <p className="notice error">Your library could not be read for a backup. You can still continue; it will be updated in place.</p>
        ) : (
          <div className="row">
            <button onClick={saveLight} disabled={!old || busy}>
              Save backup (texts and progress)
            </button>
            {recordings > 0 && (
              <button onClick={saveComplete} disabled={!old || busy}>
                Save backup with {recordings} recordings
              </button>
            )}
          </div>
        )}
        {busy && <p className="small" role="status">Preparing the backup…</p>}
        {msg && (
          <p className={`notice ${msg.kind === 'error' ? 'error' : ''}`} role="status">
            {msg.text}
          </p>
        )}
        <p className="small muted">If Imitatio is open in another tab or window, close it first.</p>
        <div>
          <button className="primary" onClick={proceed} disabled={busy}>
            Continue to Imitatio
          </button>
        </div>
      </div>
    </main>
  );
}
