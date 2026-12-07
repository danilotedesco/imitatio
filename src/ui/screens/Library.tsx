import { useState } from 'react';
import { deleteDoc, listDocs, listProgress } from '../../storage/db';
import { findLanguage, languageLabel } from '../../core/languages';
import { Icon } from '../components/Icon';
import { ProgressBar, timeAgo, useAsync } from '../components/common';
import { docCompletion } from '../docStats';

const KIND_LABEL: Record<string, string> = { paste: 'Pasted', txt: 'TXT', md: 'Markdown', pdf: 'PDF', docx: 'Word', epub: 'EPUB', csv: 'CSV', audio: 'Audio' };

export function Library() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [docs, progress] = await Promise.all([listDocs(), listProgress()]);
    return docs.map((d) => ({ doc: d, progress: progress.find((p) => p.docId === d.id) }));
  }, []);
  const [q, setQ] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);

  const needle = q.toLowerCase();
  const items = (data ?? []).filter(({ doc }) => !q || doc.title.toLowerCase().includes(needle) || doc.text.toLowerCase().includes(needle) || !!doc.translation?.text.toLowerCase().includes(needle));

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <h1>My Library</h1>
          <p className="muted small">Stored only on this device.</p>
        </div>
        <div className="row">
          <a className="btn" href="#/import?tab=file">
            <Icon name="upload" size={16} /> Import file
          </a>
          <a className="btn btn-primary" href="#/import?tab=paste">
            <Icon name="plus" size={16} /> New text
          </a>
        </div>
      </div>
      {error && <p className="notice error">Your library could not be opened: {error.message}</p>}
      {data && data.length > 3 && <input type="search" placeholder="Search titles and text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search library" />}
      {!loading && data?.length === 0 && (
        <div className="card flat stack" style={{ alignItems: 'flex-start' }}>
          <p>Your library is empty.</p>
          <p className="muted small">Paste a text or import a document to begin.</p>
        </div>
      )}
      <div className="doc-list">
        {items.map(({ doc, progress }) => {
          const c = docCompletion(doc, progress);
          return (
            <article key={doc.id} className="card doc-item" data-testid="doc-item">
              <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                <h3>
                  <a href={`#/practice/${doc.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {doc.title}
                  </a>
                </h3>
                <div className="meta">
                  <span className="badge lang">{findLanguage(doc.lang).label}</span>
                  {doc.translation && (
                    <span className="badge ref" title="Has a translation" data-testid="translation-badge">
                      <Icon name="translate" size={12} /> {languageLabel(doc.translation.lang)}
                    </span>
                  )}
                  <span className="meta-text">
                    {KIND_LABEL[doc.source.kind] ?? doc.source.kind} · {c.done}/{c.total} practised · {timeAgo(progress?.updatedAt ?? doc.updatedAt)}
                  </span>
                </div>
              </div>
              <div className="row doc-actions">
                {confirming === doc.id ? (
                  <>
                    <span className="small">Delete this document and its recordings?</span>
                    <button
                      className="danger"
                      onClick={async () => {
                        await deleteDoc(doc.id);
                        setConfirming(null);
                        reload();
                      }}
                    >
                      Delete
                    </button>
                    <button className="ghost" onClick={() => setConfirming(null)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <a className="btn btn-primary" href={`#/practice/${doc.id}`}>
                      <Icon name="play" size={14} /> Practice
                    </a>
                    <a className="btn ghost" href={doc.source.kind === 'audio' ? `#/audio/${doc.id}` : `#/doc/${doc.id}`} aria-label={`Edit ${doc.title}`} title={doc.source.kind === 'audio' ? 'Edit segments' : 'Edit text'}>
                      <Icon name="edit" size={18} />
                    </a>
                    <button className="ghost icon-btn" onClick={() => setConfirming(doc.id)} aria-label={`Delete ${doc.title}`} title="Delete">
                      <Icon name="trash" size={18} />
                    </button>
                  </>
                )}
              </div>
              <ProgressBar value={c.ratio} label={`${doc.title} progress`} />
            </article>
          );
        })}
      </div>
    </div>
  );
}
