import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../../core/languages';
import { countRecordings, deleteAllRecordings, deleteEverything, exportBackup, importBackup, type RestoreCounts } from '../../storage/db';
import { recordingSupported } from '../../audio/recorder';
import { speechSupported, voiceMatch } from '../../audio/webSpeech';
import { DEFAULT_PRACTICE, getSettings, resetSettings, restoreSettings, updatePractice, updateSettings, useSettings, type Theme } from '../../settings';
import { downloadBlob, formatMB, today } from '../download';
import { LanguageSelect, useAsync, useVoices, VoiceSelect } from '../components/common';
import { PracticeSettingsPanel } from '../components/PracticeSettingsPanel';

const THEMES: { id: Theme; label: string }[] = [
  { id: 'system', label: 'Automatic' },
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
];

export function SettingsScreen() {
  const s = useSettings();
  const { voices, loaded } = useVoices();
  const recCount = useAsync(() => countRecordings(), []);
  const storage = useAsync(async () => (navigator.storage?.estimate ? navigator.storage.estimate() : null), []);
  const persisted = useAsync(async () => (navigator.storage?.persisted ? navigator.storage.persisted() : false), []);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const audio = useAsync(async () => (await import('../../storage/completeBackup')).audioBytes(), []);
  const [micState, setMicState] = useState<string>('unknown');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((p) => {
        setMicState(p.state);
        p.onchange = () => setMicState(p.state);
      })
      .catch(() => undefined);
  }, []);

  async function doExport() {
    const data = await exportBackup(__APP_VERSION__, getSettings());
    downloadBlob(`imitatio-backup-${today()}.json`, new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    setMsg({ kind: 'ok', text: `Exported ${data.docs.length} texts with progress, statistics, marked segments, session history and settings. Recordings and imported audio are not in this file.` });
  }

  async function doExportComplete() {
    setBusy('Preparing the complete backup…');
    try {
      const { exportCompleteBackup } = await import('../../storage/completeBackup');
      const { blob, manifest } = await exportCompleteBackup({ appVersion: __APP_VERSION__, settings: getSettings(), onProgress: (d, t) => setBusy(`Preparing the complete backup… ${d} of ${t} audio files`) });
      downloadBlob(`imitatio-complete-backup-${today()}.zip`, blob);
      const c = manifest.counts;
      setMsg({ kind: 'ok', text: `Exported ${c.docs} texts, ${c.recordings} recordings and ${c.media} imported audio files (${formatMB(blob.size)}), with progress, history and settings. The file contains your voice: keep it private.` });
    } catch (e) {
      setMsg({ kind: 'error', text: `The complete backup could not be made: ${(e as Error).message || 'the browser ran out of memory or storage'}. The backup without audio still works.` });
    } finally {
      setBusy(null);
    }
  }

  function applySettings(raw: unknown) {
    if (raw === undefined) return '';
    restoreSettings(raw);
    return ' Settings were restored.';
  }

  /** Warning about translations left out of a restore because they were damaged in the file. */
  function translationNote(r: RestoreCounts) {
    const t = r.droppedTranslations ?? 0;
    const a = r.droppedAlignments ?? 0;
    let out = '';
    if (t) out += ` ${t} ${t === 1 ? 'translation was' : 'translations were'} damaged in the backup file and left out; ${t === 1 ? 'its text was' : 'their texts were'} restored without ${t === 1 ? 'it' : 'them'}.`;
    if (a) out += ` ${a} corrected ${a === 1 ? 'alignment was' : 'alignments were'} damaged and left out; ${a === 1 ? 'that translation is' : 'those translations are'} aligned automatically again.`;
    return out;
  }

  async function doImport(f: File) {
    setBusy('Restoring…');
    try {
      const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
      if (head[0] === 0x50 && head[1] === 0x4b) {
        const { NotEnoughSpaceError, readCompleteBackup, restoreCompleteBackup } = await import('../../storage/completeBackup');
        const b = await readCompleteBackup(f);
        let r;
        let audioNote = '';
        try {
          r = await restoreCompleteBackup(b);
        } catch (e) {
          if (e instanceof NotEnoughSpaceError || !b.audio.length) throw e;
          // The browser refused the audio (for example in private browsing): restore the rest.
          r = await restoreCompleteBackup(b, { audio: false });
          audioNote = ` The ${b.audio.length} audio files could not be stored in this browser (private browsing cannot store audio) and were not restored.`;
        }
        const damaged = r.damaged.length ? ` ${r.damaged.length} audio files were damaged in the backup file and were skipped.` : '';
        const orphaned = r.orphaned ? ` ${r.orphaned} audio files belonged to texts that are not in the backup and were skipped.` : '';
        const trNote = translationNote(r);
        setMsg({ kind: audioNote || damaged ? 'error' : trNote ? 'warn' : 'ok', text: `Restored ${r.docs} texts, ${r.review} marked segments, ${r.sessions} sessions, ${r.recordings} recordings and ${r.media} imported audio files.${applySettings(r.settings)}${audioNote}${damaged}${trNote}${orphaned}` });
      } else {
        const r = await importBackup(JSON.parse(await f.text()));
        const trNote = translationNote(r);
        setMsg({ kind: trNote ? 'warn' : 'ok', text: `Restored ${r.docs} texts, ${r.review} marked segments and ${r.sessions} sessions.${applySettings(r.settings)}${trNote}` });
      }
      recCount.reload();
      audio.reload();
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof SyntaxError ? 'This file is not an Imitatio backup.' : `Nothing was changed. ${(e as Error).message}` });
    } finally {
      setBusy(null);
    }
  }

  const installed = LANGUAGES.map((l) => {
    const m = voices.map((v) => voiceMatch(l.tag, v));
    return { l, has: m.includes('exact') || m.includes('approx'), accentOnly: !m.includes('exact') && !m.includes('approx') && m.includes('accent'), online: voices.filter((v, i) => m[i] && m[i] !== 'accent').every((v) => !v.localService) };
  });

  return (
    <div className="page fade-in">
      <h1>Settings</h1>
      {msg && (
        <p className={`notice ${msg.kind === 'ok' ? '' : msg.kind}`} role="status">
          {msg.text}
        </p>
      )}

      <section className="card stack" aria-labelledby="appearance-h">
        <h2 id="appearance-h">Appearance and reading</h2>
        <div className="segmented" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} aria-pressed={s.theme === t.id} onClick={() => updateSettings({ theme: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <label>
            Text size: {Math.round(s.fontScale * 100)}%
            <input type="range" min={0.8} max={1.6} step={0.05} value={s.fontScale} onChange={(e) => updateSettings({ fontScale: Number(e.target.value) })} />
          </label>
          <label>
            Line spacing: {s.lineHeight.toFixed(1)}
            <input type="range" min={1.3} max={2.2} step={0.1} value={s.lineHeight} onChange={(e) => updateSettings({ lineHeight: Number(e.target.value) })} />
          </label>
        </div>
        <p className="serif" style={{ fontSize: `calc(1.15rem * ${s.fontScale})`, lineHeight: s.lineHeight }}>
          Listen carefully to each sentence, then imitate its rhythm and melody.
        </p>
        <fieldset className="stack tight-fieldset">
          <legend className="small muted">Translations (for texts that have one; press T to switch while practising)</legend>
          <label className="inline">
            <input type="checkbox" checked={s.showTranslation} onChange={(e) => updateSettings({ showTranslation: e.target.checked })} /> Show the translation with the practice text
          </label>
          <label className="inline">
            <input type="checkbox" checked={s.immersionTranslation === true} onChange={(e) => updateSettings({ immersionTranslation: e.target.checked })} /> Show the translation when the practice text is hidden (reverse translation)
          </label>
          <label>
            On large screens, show the translation
            <select value={s.translationLayout} onChange={(e) => updateSettings({ translationLayout: e.target.value === 'stacked' ? 'stacked' : 'side' })} data-testid="translation-layout">
              <option value="side">Beside the practice text</option>
              <option value="stacked">Below the practice text</option>
            </select>
          </label>
        </fieldset>
      </section>

      <section className="card stack" aria-labelledby="voices-h">
        <h2 id="voices-h">Voices</h2>
        <p className="small muted">
          Imitatio uses the speech voices provided by your browser and operating system. Voices the browser reports as local run on this device and work offline. Voices marked “online” are services of the browser or system vendor: the text being read is sent to them and they need a connection. Imitatio cannot check what a vendor’s voice does with text, so choose a local voice for private material. Quality varies; “Enhanced”, “Premium”, “Natural” and “Neural” voices usually sound best.
        </p>
        {!speechSupported() && <p className="notice error">This browser does not support speech synthesis.</p>}
        <LanguageSelect value={s.defaultLang} onChange={(v) => updateSettings({ defaultLang: v })} label="Default language for new texts" />
        <VoiceSelect lang={s.defaultLang} />
        {loaded && (
          <details>
            <summary className="small">Installed voices by language ({voices.length} total)</summary>
            <ul className="small" style={{ lineHeight: 1.9 }}>
              {installed.map(({ l, has, accentOnly, online }) => (
                <li key={l.tag}>
                  {l.label}: {has ? (online ? 'online voices only' : 'available') : accentOnly ? 'only a different regional accent' : <span style={{ color: 'var(--danger)' }}>no voice installed</span>}
                  {l.note ? <span className="muted"> ({l.note})</span> : null}
                </li>
              ))}
            </ul>
          </details>
        )}
        <details>
          <summary className="small">How to add better voices</summary>
          <ul className="small" style={{ lineHeight: 1.7 }}>
            <li>
              <strong>Mac:</strong> System Settings → Accessibility → Spoken Content → System Voice → Manage Voices. Download “Premium” or “Enhanced” voices.
            </li>
            <li>
              <strong>iPhone / iPad:</strong> Settings → Accessibility → Spoken Content → Voices. Download “Enhanced” or “Premium” voices.
            </li>
            <li>
              <strong>Windows:</strong> Settings → Time &amp; language → Speech → Add voices. Microsoft Edge also offers online “Natural” voices.
            </li>
            <li>
              <strong>Android:</strong> Settings → Accessibility → Text-to-speech output → install voice data for your languages (Google Speech Services).
            </li>
            <li>Restart the browser after installing voices.</li>
          </ul>
        </details>
      </section>

      <section className="card stack" aria-labelledby="practice-h">
        <div className="row between">
          <h2 id="practice-h">Practice defaults</h2>
          <button className="ghost small" onClick={() => updatePractice(DEFAULT_PRACTICE)}>
            Restore defaults
          </button>
        </div>
        <div className="segmented" role="group" aria-label="Default mode">
          {(['listen', 'repeat', 'shadow'] as const).map((m) => (
            <button key={m} aria-pressed={s.practice.mode === m} onClick={() => updatePractice({ mode: m })}>
              {m === 'listen' ? 'Listen' : m === 'repeat' ? 'Repeat' : 'Shadow'}
            </button>
          ))}
        </div>
        <PracticeSettingsPanel s={s.practice} />
        <hr className="divider" />
        <label className="inline">
          <input type="checkbox" checked={s.autoPauseHidden} onChange={(e) => updateSettings({ autoPauseHidden: e.target.checked })} /> Pause Repeat and Shadow practice when Imitatio goes to the background
        </label>
        <label className="inline">
          <input type="checkbox" checked={s.askReflection} onChange={(e) => updateSettings({ askReflection: e.target.checked })} /> After a session, ask how it felt (optional, four quick questions)
        </label>
      </section>

      <section className="card stack" aria-labelledby="mic-h">
        <h2 id="mic-h">Microphone and recordings</h2>
        <p className="small muted">
          {recordingSupported() ? `Microphone permission: ${micState}.` : 'Recording is not supported in this browser.'} The microphone is only used when you turn on recording in a practice session. Recordings never leave this device.
        </p>
        <div className="row between">
          <span>{recCount.data ?? 0} recordings stored</span>
          <button
            className="danger"
            disabled={!recCount.data}
            onClick={async () => {
              await deleteAllRecordings();
              recCount.reload();
              setMsg({ kind: 'ok', text: 'All recordings were deleted.' });
            }}
          >
            Delete all recordings
          </button>
        </div>
      </section>

      <section className="card stack" aria-labelledby="data-h">
        <h2 id="data-h">Your data</h2>
        <p className="small muted">
          Documents, progress and recordings are stored only in this browser on this device. Nothing is uploaded.
          {storage.data ? ` Using ${((storage.data.usage ?? 0) / 1048576).toFixed(1)} MB.` : ''} {persisted.data ? 'Storage is protected from automatic clean-up.' : 'The browser may clear storage if the device runs low on space; export a backup regularly.'}
        </p>
        <h3 className="small">Backups</h3>
        <ul className="small muted" style={{ margin: 0, paddingLeft: '1.2em', lineHeight: 1.6 }}>
          <li>
            <strong>Backup without audio</strong> (small JSON file): texts, progress, statistics, marked segments, session history and settings.
          </li>
          <li>
            <strong>Complete backup</strong> (ZIP file): all of the above plus your recordings and imported audio
            {audio.data ? ` (${audio.data.files} audio files, about ${formatMB(audio.data.bytes)})` : ''}. It contains your voice: keep the file private.
          </li>
        </ul>
        <div className="row">
          <button onClick={doExport} disabled={!!busy}>
            Export backup without audio
          </button>
          <button onClick={doExportComplete} disabled={!!busy}>
            Export complete backup
          </button>
          <button onClick={() => fileRef.current?.click()} disabled={!!busy}>
            Restore backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,application/zip,.zip"
            className="visually-hidden"
            aria-label="Backup file to restore"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
        </div>
        {busy && (
          <p className="small" role="status" aria-live="polite">
            {busy}
          </p>
        )}
        <p className="small muted">Restoring adds the backup's texts to this device and replaces texts with the same identity; nothing else is deleted. If a restore fails, nothing is changed.</p>
        <hr className="divider" />
        {confirmWipe ? (
          <div className="row">
            <span className="small">This deletes all documents, audio files, recordings, progress, marked segments, statistics and session history on this device.</span>
            <button
              className="danger"
              onClick={async () => {
                await deleteEverything();
                resetSettings();
                setConfirmWipe(false);
                recCount.reload();
                setMsg({ kind: 'ok', text: 'All data was deleted.' });
              }}
            >
              Delete everything
            </button>
            <button className="ghost" onClick={() => setConfirmWipe(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="danger" style={{ alignSelf: 'flex-start' }} onClick={() => setConfirmWipe(true)}>
            Delete all data…
          </button>
        )}
      </section>

      <section className="card stack" aria-labelledby="about-h">
        <h2 id="about-h">About</h2>
        <a href="#/about">Learning methods and scientific foundations</a>
        <span className="small muted">
          Imitatio {__APP_VERSION__}. Keyboard: Space play/pause · ← → previous/next · R repeat · + more time · Enter continue.
        </span>
      </section>
    </div>
  );
}
