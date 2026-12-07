import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ACCEPTED_EXTENSIONS, extractFile, ExtractionError } from '../../extract';
import { cleanupText, DEFAULT_CLEANUP } from '../../core/cleanup';
import { guessLanguage, LANGUAGES, READING_LANGUAGES, textDirection } from '../../core/languages';
import { buildBilingual, rowStatuses } from '../../core/align';
import type { DocTranslation, SourceKind } from '../../core/types';
import { Icon } from './Icon';

/** Pre-selects a language from the text's most common words; the learner always confirms. */
export function defaultLangFor(text: string, fallback: string, avoid?: string) {
  const g = guessLanguage(text);
  if (!g) return fallback;
  if (fallback.split('-')[0] === g) return fallback;
  const options = LANGUAGES.filter((l) => l.tag.split('-')[0] === g);
  return (options.find((l) => l.tag !== avoid) ?? options[0])?.tag ?? fallback;
}

/** Text files that can be read as a practice text or a translation (no CSV pairs, no audio). */
const TEXT_EXTENSIONS = ACCEPTED_EXTENSIONS.filter((e) => e !== '.csv' && e !== '.tsv');

export interface ImportedText {
  text: string;
  title: string;
  kind: SourceKind;
  fileName: string;
  warnings: string[];
}

/** "Import from file" for a text field: the file is read on the device and cleaned like a normal import. */
export function TextFileButton({ onText, onError, label = 'Import from file', testId }: { onText: (t: ImportedText) => void; onError: (m: string) => void; label?: string; testId?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  async function read(file: File) {
    setBusy(`Reading ${file.name}…`);
    try {
      const r = await extractFile(file, { onProgress: (p, t) => setBusy(`Reading page ${p} of ${t}…`) });
      if (r.kind === 'csv') throw new ExtractionError('CSV files hold prompt/response pairs; import them from “Import file” instead.');
      const cleanup = r.kind === 'pdf' ? DEFAULT_CLEANUP : { joinLines: r.kind === 'txt', removeCitations: false, removePageArtifacts: false, removeReferences: false };
      onText({ text: cleanupText(r.text, cleanup).trim(), title: r.title, kind: r.kind, fileName: file.name, warnings: r.warnings });
    } catch (e) {
      onError(e instanceof ExtractionError ? e.message : `This file could not be read: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={TEXT_EXTENSIONS.join(',')}
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        data-testid={testId}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
          e.target.value = '';
        }}
      />
      <button type="button" className="small" onClick={() => input.current?.click()} disabled={!!busy}>
        <Icon name="file" size={15} /> {busy ?? label}
      </button>
    </>
  );
}

/** Live summary of how the translation lines up with the practice text. */
export function AlignmentSummary({ text, lang, title, translation, docId }: { text: string; lang: string; title: string; translation: DocTranslation; docId?: string }) {
  const deferred = useDeferredValue({ text, lang, title, translation });
  const info = useMemo(() => {
    const map = buildBilingual(deferred);
    if (!map) return null;
    const st = rowStatuses(map);
    return { t: map.target.length, r: map.ref.length, check: st.filter((x) => x === 'approximate' || x === 'unmatched').length, manual: map.manual, stale: map.stale, remapped: map.remapped };
  }, [deferred]);
  if (!info) return null;
  return (
    <p className="small muted" data-testid="alignment-summary">
      {info.t} practice sentences · {info.r} translation sentences ·{' '}
      {info.check === 0 ? 'no row to check' : `${info.check} ${info.check === 1 ? 'row' : 'rows'} to check`}
      {info.manual && !info.remapped && ' · your corrections are kept'}
      {info.remapped && ' · the text changed: your corrections are kept where the sentences are unchanged, and the rows around the change are aligned again'}
      {info.stale && ' · the text changed since you corrected the alignment, and the corrections cannot be carried over, so it is aligned again automatically'}
      {docId && (
        <>
          {' · '}
          <a href={`#/align/${docId}`}>Check alignment</a>
        </>
      )}
    </p>
  );
}

/**
 * The optional translation of a document: language, text, import from file and removal.
 * `value` null means "no translation".
 */
export function TranslationFields({
  value,
  onChange,
  practiceLang,
  practiceText,
  title,
  docId,
  minHeight = 220,
}: {
  value: DocTranslation | null;
  onChange: (t: DocTranslation | null) => void;
  practiceLang: string;
  practiceText: string;
  title: string;
  docId?: string;
  minHeight?: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  if (!value) {
    return (
      <div className="translation-add">
        <button type="button" onClick={() => onChange({ lang: practiceLang.startsWith('en') ? 'es-ES' : 'en-US', text: '' })} data-testid="add-translation">
          <Icon name="translate" size={16} /> Add a translation (optional)
        </button>
        <p className="small muted">A translation in a language you know is shown beside the practice text, to help you understand it. It is never read aloud.</p>
      </div>
    );
  }
  const setText = (text: string, source?: DocTranslation['source']) => {
    // Guess the language from the first text entered, unless the learner already chose one.
    const lang = value.text.trim() === '' && text.trim() ? defaultLangFor(text, value.lang, practiceLang) : value.lang;
    onChange({ ...value, text, lang, ...(source ? { source } : {}) });
  };
  return (
    <section className="translation-fields stack" aria-label="Translation">
      <div className="row between">
        <h2 className="h-small">
          <Icon name="translate" size={18} /> Translation <span className="muted small">(optional)</span>
        </h2>
        <button type="button" className="ghost small danger" onClick={() => onChange(null)}>
          <Icon name="trash" size={15} /> Remove translation
        </button>
      </div>
      {error && <p className="notice error small">{error}</p>}
      {warnings.map((w) => (
        <p key={w} className="notice warn small">
          {w}
        </p>
      ))}
      <div className="grid-2">
        <label>
          Translation language
          <select
            value={value.lang}
            onChange={(e) => {
              const lang = e.target.value;
              const lines = READING_LANGUAGES.find((l) => l.tag === lang)?.lines;
              // Scripts without sentence marks (Thai): suggest one sentence per line.
              onChange({ ...value, lang, ...(lines ? { split: 'lines' as const } : {}) });
            }}
          >
            {!READING_LANGUAGES.some((l) => l.tag === value.lang) && <option value={value.lang}>{value.lang}</option>}
            {READING_LANGUAGES.map((l) => (
              <option key={l.tag} value={l.tag}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <TextFileButton
            testId="translation-file"
            onError={setError}
            onText={(t) => {
              setError(null);
              setWarnings(t.warnings);
              setText(t.text, { kind: t.kind, fileName: t.fileName });
            }}
          />
        </div>
      </div>
      <label>
        Translation text
        <textarea
          className="ref-textarea"
          value={value.text}
          lang={value.lang}
          dir={textDirection(value.lang)}
          onChange={(e) => setText(e.target.value)}
          style={{ minHeight }}
          placeholder="Paste the translation here. Keep the same chapters (# lines) and paragraphs as the practice text when you can: they help to line the two texts up."
          data-testid="translation-text"
        />
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={value.split === 'lines'}
          onChange={(e) => {
            const { split: _s, ...rest } = value;
            onChange(e.target.checked ? { ...rest, split: 'lines' } : rest);
          }}
          data-testid="split-lines"
        />
        Each line of the translation is one sentence <span className="muted">(for languages without sentence punctuation, such as Thai, or a translation written line by line)</span>
      </label>
      {value.text.trim() && practiceText.trim() && <AlignmentSummary text={practiceText} lang={practiceLang} title={title} translation={value} docId={docId} />}
    </section>
  );
}
