import { useMemo, useRef, useState } from 'react';
import { ACCEPTED_EXTENSIONS, csvToText, decodeText, extractFile, ExtractionError, kindFromName } from '../../extract';
import { cleanupText, DEFAULT_CLEANUP, type CleanupOptions } from '../../core/cleanup';
import { parseSections, segmentText } from '../../core/segment';
import type { DocTranslation, SourceKind } from '../../core/types';
import { newId, saveDoc, saveMedia } from '../../storage/db';
import { AUDIO_EXTENSIONS, canPlayAudioType, isAudioFileName, readAudioDuration } from '../../audio/clipSpeaker';

const MAX_AUDIO_MB = 300;
import { navigate } from '../../router';
import { updateSettings, useSettings } from '../../settings';
import { Icon } from '../components/Icon';
import { LanguageSelect, VoiceSelect } from '../components/common';
import { defaultLangFor, TextFileButton, TranslationFields } from '../components/TranslationFields';

interface Draft {
  title: string;
  raw: string;
  kind: SourceKind;
  fileName?: string;
  warnings: string[];
  csvFile?: File;
  csvColumn: number;
  /** Optional translation entered on the first page. */
  translation?: DocTranslation | null;
}

export function Import({ tab }: { tab: 'paste' | 'file' }) {
  const settings = useSettings();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pasteTranslation, setPasteTranslation] = useState<DocTranslation | null>(null);
  const [pasteSource, setPasteSource] = useState<{ kind: SourceKind; fileName: string; warnings: string[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleAudio(file: File) {
    setError(null);
    if (file.size > MAX_AUDIO_MB * 1048576) return setError(`This audio file is larger than ${MAX_AUDIO_MB} MB. Shorten or compress it first.`);
    if (file.type && !canPlayAudioType(file.type)) return setError(`This browser cannot play ${file.type} audio. Try MP3, M4A (AAC) or WAV.`);
    setBusy(`Reading ${file.name}…`);
    try {
      const est = await navigator.storage?.estimate?.().catch(() => undefined);
      if (est?.quota && est.usage !== undefined && est.quota - est.usage < file.size * 1.2) throw new Error('There is not enough storage space on this device for this file.');
      const durationSec = await readAudioDuration(file);
      const id = newId();
      const mime = file.type || 'audio/*';
      try {
        await saveMedia({ docId: id, blob: file, mime, size: file.size, fileName: file.name, createdAt: Date.now() });
      } catch (e) {
        const name = (e as DOMException)?.name;
        if (name === 'QuotaExceededError') throw new Error('There is not enough storage space on this device for this file.');
        // Safari private browsing (and some restricted modes) cannot store audio in the browser.
        throw new Error('this browser window cannot store audio files (private browsing does not allow it). Open Imitatio in a normal window and try again.');
      }
      await saveDoc({
        id,
        title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Recording',
        text: '',
        lang: settings.defaultLang,
        source: { kind: 'audio', fileName: file.name },
        clips: [],
        media: { mime, size: file.size, durationSec },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      navigate(`/audio/${id}`);
    } catch (e) {
      setError(`This audio file could not be imported: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  async function handleFile(file: File) {
    if (isAudioFileName(file.name) || file.type.startsWith('audio/')) return handleAudio(file);
    setError(null);
    setBusy(`Reading ${file.name}…`);
    try {
      const r = await extractFile(file, { onProgress: (p, t) => setBusy(`Reading page ${p} of ${t}…`) });
      setDraft({ title: r.title, raw: r.text, kind: r.kind, fileName: file.name, warnings: r.warnings, csvFile: r.kind === 'csv' ? file : undefined, csvColumn: 0 });
    } catch (e) {
      setError(e instanceof ExtractionError ? e.message : `This file could not be read: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  if (draft) return <Review draft={draft} setDraft={setDraft} defaultLang={settings.defaultLang} onCancel={() => setDraft(null)} />;

  return (
    <div className="page fade-in">
      <div className="page-head">
        <h1>Add to library</h1>
        <div className="segmented" role="group" aria-label="Import method">
          <button aria-pressed={tab === 'paste'} onClick={() => navigate('/import?tab=paste')}>
            Paste text
          </button>
          <button aria-pressed={tab === 'file'} onClick={() => navigate('/import?tab=file')}>
            Import file
          </button>
        </div>
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {tab === 'paste' ? (
        <section className="card stack">
          <label>
            Title
            <input type="text" value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} placeholder="e.g. Chapter 3 — Le Petit Prince" />
          </label>
          <div className="field-head">
            <label htmlFor="practice-text">Text to practise</label>
            <TextFileButton
              testId="practice-file"
              onError={setError}
              onText={(t) => {
                setError(null);
                setPasteText(t.text);
                setPasteSource({ kind: t.kind, fileName: t.fileName, warnings: t.warnings });
                if (!pasteTitle.trim()) setPasteTitle(t.title);
              }}
            />
          </div>
          <textarea
            id="practice-text"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste or type the text you want to practise aloud. Use a line starting with # for chapter titles."
            data-testid="paste-text"
          />
          <TranslationFields value={pasteTranslation} onChange={setPasteTranslation} practiceLang={settings.defaultLang} practiceText={pasteText} title={pasteTitle} minHeight={160} />
          <div className="row">
            <button
              className="primary"
              disabled={!pasteText.trim()}
              onClick={() =>
                setDraft({
                  title: pasteTitle.trim() || pasteText.trim().split(/\s+/).slice(0, 6).join(' '),
                  raw: pasteText,
                  kind: pasteSource?.kind ?? 'paste',
                  fileName: pasteSource?.fileName,
                  warnings: pasteSource?.warnings ?? [],
                  csvColumn: 0,
                  translation: pasteTranslation,
                })
              }
            >
              Continue
            </button>
            <span className="small muted">Next, you will check the languages and the text before saving.</span>
          </div>
        </section>
      ) : (
        <section
          className={`card dropzone ${over ? 'over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files[0];
            if (f) void handleFile(f);
          }}
        >
          <Icon name="upload" size={30} />
          <p style={{ color: 'var(--text)' }}>{busy ?? 'Drop a file here, or choose one'}</p>
          <p className="small">PDF, Word (.docx), EPUB, Markdown, TXT, CSV — or a recording of a real speaker (MP3, M4A, WAV, OGG…). Read on your device, never uploaded.</p>
          <input
            ref={fileInput}
            type="file"
            accept={[...ACCEPTED_EXTENSIONS, ...AUDIO_EXTENSIONS, 'audio/*'].join(',')}
            className="visually-hidden"
            data-testid="file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = '';
            }}
          />
          <button className="primary" disabled={!!busy} onClick={() => fileInput.current?.click()}>
            Choose file
          </button>
        </section>
      )}
    </div>
  );
}

function Review({ draft, setDraft, defaultLang, onCancel }: { draft: Draft; setDraft: (d: Draft) => void; defaultLang: string; onCancel: () => void }) {
  const isPdfLike = draft.kind === 'pdf';
  const [cleanup, setCleanup] = useState<CleanupOptions>(isPdfLike ? DEFAULT_CLEANUP : { joinLines: draft.kind === 'txt', removeCitations: false, removePageArtifacts: false, removeReferences: false });
  const cleaned = useMemo(() => (draft.kind === 'csv' ? draft.raw : cleanupText(draft.raw, cleanup)), [draft.raw, draft.kind, cleanup]);
  const [text, setText] = useState(cleaned);
  const [edited, setEdited] = useState(false);
  const [lang, setLang] = useState(() => defaultLangFor(cleaned, defaultLang));
  // The translation's language was guessed before the practice language was known: guess again if they clash.
  const [translation, setTranslation] = useState<DocTranslation | null>(() => {
    const t = draft.translation;
    if (!t) return null;
    const practice = defaultLangFor(cleaned, defaultLang);
    return t.text.trim() && t.lang === practice ? { ...t, lang: defaultLangFor(t.text, practice === 'en-US' ? 'en-GB' : 'en-US', practice) } : t;
  });
  const [promptLang, setPromptLang] = useState(draft.kind === 'csv' ? 'en-US' : '');
  const [title, setTitle] = useState(draft.title);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-apply clean-up when options change, unless the user already edited by hand.
  const [lastCleaned, setLastCleaned] = useState(cleaned);
  if (cleaned !== lastCleaned) {
    setLastCleaned(cleaned);
    if (!edited) setText(cleaned);
  }

  const stats = useMemo(() => {
    const sections = parseSections(text);
    return { sections: sections.filter((s) => s.title).length, sentences: segmentText(text, 'sentence', lang).length, words: text.split(/\s+/).filter(Boolean).length };
  }, [text, lang]);

  async function changeCsvColumn(col: number) {
    if (!draft.csvFile) return;
    const r = await csvToText(decodeText(await draft.csvFile.arrayBuffer()), col);
    setDraft({ ...draft, raw: r.text, csvColumn: col });
    setEdited(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const id = newId();
      await saveDoc({
        id,
        title: title.trim() || 'Untitled',
        text: text.trim(),
        lang,
        promptLang: promptLang || undefined,
        source: { kind: draft.kind, fileName: draft.fileName },
        ...(translation && translation.text.trim() ? { translation: { ...translation, text: translation.text.trim() } } : {}),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      updateSettings({ defaultLang: lang });
      navigate(`/practice/${id}`);
    } catch (e) {
      setError(`Could not save: ${(e as Error).message}. Your browser storage may be full or disabled (private browsing).`);
      setSaving(false);
    }
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <h1>Review text</h1>
          <p className="muted small">Check and edit the text before saving. {draft.fileName && `From ${draft.fileName}.`}</p>
        </div>
        <button className="ghost" onClick={onCancel}>
          <Icon name="back" size={16} /> Back
        </button>
      </div>
      {draft.warnings.map((w) => (
        <p key={w} className="notice warn small">
          {w}
        </p>
      ))}
      {error && <p className="notice error">{error}</p>}
      <section className="card stack">
        <label>
          Title
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="grid-2">
          <LanguageSelect value={lang} onChange={setLang} label="Language and accent to practise" />
          <VoiceSelect lang={lang} />
        </div>
        {draft.kind === 'csv' && (
          <div className="grid-2">
            <label>
              Column to practise
              <select value={draft.csvColumn} onChange={(e) => void changeCsvColumn(Number(e.target.value))}>
                <option value={0}>First column (second column is the prompt)</option>
                <option value={1}>Second column (first column is the prompt)</option>
              </select>
            </label>
            <LanguageSelect value={promptLang} onChange={setPromptLang} label="Prompt language" />
          </div>
        )}
        {draft.kind !== 'csv' && draft.kind !== 'paste' && (
          <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0, gap: 6 }}>
            <legend className="small muted" style={{ marginBottom: 6 }}>
              Clean-up (optional)
            </legend>
            <label className="inline">
              <input type="checkbox" checked={cleanup.joinLines} onChange={(e) => setCleanup({ ...cleanup, joinLines: e.target.checked })} /> Join broken lines and hyphenated words
            </label>
            <label className="inline">
              <input type="checkbox" checked={cleanup.removePageArtifacts} onChange={(e) => setCleanup({ ...cleanup, removePageArtifacts: e.target.checked })} /> Remove page numbers and repeated headers/footers
            </label>
            <label className="inline">
              <input type="checkbox" checked={cleanup.removeCitations} onChange={(e) => setCleanup({ ...cleanup, removeCitations: e.target.checked })} /> Remove citation markers like [12] or (Smith, 2020)
            </label>
            <label className="inline">
              <input type="checkbox" checked={cleanup.removeReferences} onChange={(e) => setCleanup({ ...cleanup, removeReferences: e.target.checked })} /> Remove the final References / Bibliography section
            </label>
            {edited && <p className="small muted">You edited the text by hand, so changing these options no longer replaces it.</p>}
          </fieldset>
        )}
        <label>
          Text to practise
          <textarea
            value={text}
            lang={lang}
            onChange={(e) => {
              setText(e.target.value);
              setEdited(true);
            }}
            style={{ minHeight: 360 }}
            data-testid="doc-text"
            aria-describedby="text-stats"
          />
        </label>
        <p id="text-stats" className="small muted">
          {stats.words.toLocaleString()} words · {stats.sentences.toLocaleString()} sentences{stats.sections ? ` · ${stats.sections} sections` : ''}. Lines starting with “# ” become chapters; blank lines separate paragraphs.
        </p>
        {draft.kind !== 'csv' && (
          <>
            <hr className="divider" />
            <TranslationFields value={translation} onChange={setTranslation} practiceLang={lang} practiceText={text} title={title} />
            {translation && translation.text.trim() && translation.lang === lang && <p className="notice warn small">The translation has the same language as the practice text. Choose the language of the translation above.</p>}
          </>
        )}
        <div className="row">
          <button className="primary" onClick={save} disabled={saving || !text.trim()}>
            <Icon name="check" size={16} /> Save and practise
          </button>
          <button className="ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
}

export { kindFromName };
