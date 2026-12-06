import { useEffect, useMemo, useState } from 'react';
import { deleteDoc, getDoc, saveDoc } from '../../storage/db';
import { segmentText } from '../../core/segment';
import type { ImitatioDoc } from '../../core/types';
import { navigate } from '../../router';
import { Icon } from '../components/Icon';
import { LanguageSelect, VoiceSelect } from '../components/common';

export function DocEditor({ id }: { id: string }) {
  const [doc, setDoc] = useState<ImitatioDoc | null | undefined>(undefined);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDoc(id).then((d) => setDoc(d ?? null), (e) => setError(String(e)));
  }, [id]);

  const counts = useMemo(() => {
    if (!doc) return null;
    return { sentences: segmentText(doc.text, 'sentence', doc.lang).length, phrases: segmentText(doc.text, 'phrase', doc.lang).length, paragraphs: segmentText(doc.text, 'paragraph', doc.lang).length };
  }, [doc]);

  if (doc === undefined) return <div className="page" aria-busy="true" />;
  if (doc && doc.source.kind === 'audio') {
    navigate(`/audio/${doc.id}`);
    return null;
  }
  if (doc === null)
    return (
      <div className="page">
        <p className="notice error">This document no longer exists.</p>
        <a href="#/library">Back to library</a>
      </div>
    );

  const update = (patch: Partial<ImitatioDoc>) => {
    setDoc({ ...doc, ...patch });
    setDirty(true);
    setSaved(false);
  };

  async function save() {
    try {
      await saveDoc(doc!);
      setDirty(false);
      setSaved(true);
    } catch (e) {
      setError(`Could not save: ${(e as Error).message}`);
    }
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <a href="#/library" className="small">
            ← Library
          </a>
          <h1>Edit text</h1>
        </div>
        <div className="row">
          <a className="btn" href={`#/practice/${doc.id}`}>
            <Icon name="play" size={14} /> Practice
          </a>
          <button className="primary" onClick={save} disabled={!dirty}>
            {saved && !dirty ? 'Saved' : 'Save changes'}
          </button>
        </div>
      </div>
      {error && <p className="notice error">{error}</p>}
      <section className="card stack">
        <label>
          Title
          <input type="text" value={doc.title} onChange={(e) => update({ title: e.target.value })} />
        </label>
        <div className="grid-2">
          <LanguageSelect value={doc.lang} onChange={(lang) => update({ lang })} label="Language and accent" />
          <VoiceSelect lang={doc.lang} />
        </div>
        {doc.promptLang !== undefined && <LanguageSelect value={doc.promptLang} onChange={(promptLang) => update({ promptLang })} label="Prompt language" />}
        <label>
          Text
          <textarea value={doc.text} onChange={(e) => update({ text: e.target.value })} style={{ minHeight: 420 }} />
        </label>
        {counts && (
          <p className="small muted">
            {counts.paragraphs} paragraphs · {counts.sentences} sentences · {counts.phrases} phrases. Editing a sentence resets its practised mark and recording link.
          </p>
        )}
      </section>
      <section className="card flat row between">
        <span className="small muted">Deleting removes the text, its progress and its recordings from this device.</span>
        {confirmDelete ? (
          <div className="row">
            <button
              className="danger"
              onClick={async () => {
                await deleteDoc(doc.id);
                navigate('/library');
              }}
            >
              Delete permanently
            </button>
            <button className="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="danger" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" size={16} /> Delete document
          </button>
        )}
      </section>
    </div>
  );
}
