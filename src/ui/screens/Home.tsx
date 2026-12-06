import { getDoc, listDocs, listProgress, listReview, listStats, localDate, newId, saveDoc } from '../../storage/db';
import { isDue } from '../../core/review';
import { findLanguage } from '../../core/languages';
import { navigate } from '../../router';
import { SAMPLES } from '../../samples';
import { updateSettings, useSettings } from '../../settings';
import { Icon, Logo } from '../components/Icon';
import { formatDuration, LanguageSelect, ProgressBar, timeAgo, useAsync } from '../components/common';
import { docCompletion } from '../docStats';
import { useState } from 'react';

export function Home() {
  const settings = useSettings();
  const { data, loading } = useAsync(async () => {
    const [docs, progress, stats, review] = await Promise.all([listDocs(), listProgress(), listStats(), listReview()]);
    const last = settings.lastDocId ? await getDoc(settings.lastDocId) : docs[0];
    const today = localDate();
    return { docs, progress, today: stats.find((s) => s.date === today), last: last ?? docs[0], due: review.filter((r) => isDue(r, today)).length };
  }, [settings.lastDocId]);
  const [sampleLang, setSampleLang] = useState(settings.defaultLang);

  async function createSample() {
    const sample = SAMPLES[sampleLang] ?? SAMPLES['en-US'];
    const id = newId();
    await saveDoc({ id, title: sample.title, text: sample.text, lang: sampleLang, source: { kind: 'paste' }, createdAt: Date.now(), updatedAt: Date.now() });
    navigate(`/practice/${id}`);
  }

  if (loading || !data) return <div className="page" aria-busy="true" />;
  const { docs, progress, today, last, due } = data;
  const todayMs = (today?.listenMs ?? 0) + (today?.speakMs ?? 0);
  const goalMs = settings.dailyGoalMin * 60000;
  const lastProgress = last ? progress.find((p) => p.docId === last.id) : undefined;

  return (
    <div className="page fade-in">
      <div className="mobile-brand">
        <Logo size={24} />
        <span className="brand-name">Imitatio</span>
      </div>
      <header className="stack" style={{ gap: 4 }}>
        <h1 className="serif" style={{ fontWeight: 500, fontSize: '2rem' }}>Listen. Imitate. Improve.</h1>
        <p className="muted">Turn your own texts into listening and speaking practice.</p>
      </header>

      {!settings.introSeen && (
        <section className="card stack intro" aria-labelledby="intro-h">
          <div className="row between">
            <h2 id="intro-h">How Imitatio works</h2>
            <button className="ghost small" onClick={() => updateSettings({ introSeen: true })}>
              Got it
            </button>
          </div>
          <ul className="small" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
            <li><strong>Listen</strong> to a text read aloud while following it.</li>
            <li><strong>Repeat</strong>: hear a sentence, then say it during the pause.</li>
            <li><strong>Shadow</strong>: speak along with the voice, a little behind it.</li>
            <li><strong>Guided</strong>: a step-by-step routine through one passage.</li>
            <li>Record yourself if you like, mark difficult sentences, and review them on later days.</li>
          </ul>
          <p className="small muted">Everything stays on this device. Imitatio gives you practice and time to speak; it does not grade your pronunciation. <a href="#/about">Learn more</a></p>
        </section>
      )}

      {due > 0 && (
        <a className="card row between due-card" href="#/review">
          <span>
            <strong>{due}</strong> marked segment{due === 1 ? '' : 's'} due for review today
          </span>
          <span className="btn">Review</span>
        </a>
      )}

      {last ? (
        <section className="card stack" aria-labelledby="continue-h">
          <div className="row between">
            <span className="badge">Continue</span>
            <span className="small muted">{timeAgo(lastProgress?.updatedAt ?? last.updatedAt)}</span>
          </div>
          <h2 id="continue-h" className="serif" style={{ fontSize: '1.35rem', fontWeight: 500 }}>
            {last.title}
          </h2>
          <ContinueMeta doc={last} progress={lastProgress} />
          <div className="row">
            <a className="btn btn-primary" href={`#/practice/${last.id}`}>
              <Icon name="play" size={16} /> Continue practice
            </a>
            <a className="btn" href="#/library">
              Library
            </a>
          </div>
        </section>
      ) : (
        <section className="card stack">
          <h2>Start with your own material</h2>
          <ol className="muted" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
            <li>Paste a text or import a PDF, Word, EPUB, Markdown, TXT or CSV file.</li>
            <li>Choose the language, accent and voice.</li>
            <li>Listen, repeat in the pause, or shadow the speaker.</li>
          </ol>
          <div className="row">
            <a className="btn btn-primary" href="#/import?tab=paste">
              <Icon name="plus" size={16} /> Paste text
            </a>
            <a className="btn" href="#/import?tab=file">
              <Icon name="upload" size={16} /> Import a file
            </a>
          </div>
          <hr className="divider" />
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <div style={{ minWidth: 220 }}>
              <LanguageSelect value={sampleLang} onChange={setSampleLang} label="Or try a short sample text in" />
            </div>
            <button onClick={createSample}>Open sample</button>
          </div>
        </section>
      )}

      <section className="grid-2">
        <div className="card stack">
          <div className="row between">
            <h3>Today</h3>
            <span className="small muted">Goal {settings.dailyGoalMin} min</span>
          </div>
          <div className="stat">
            <span className="value">{formatDuration(todayMs)}</span>
            <span className="label">{today?.segments ?? 0} segments practised</span>
          </div>
          <ProgressBar value={todayMs / goalMs} label="Daily goal" />
        </div>
        <div className="card stack">
          <div className="row between">
            <h3>Library</h3>
            <a href="#/library" className="small">
              See all
            </a>
          </div>
          {docs.length === 0 ? (
            <p className="muted small">No documents yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {docs.slice(0, 4).map((d) => (
                <li key={d.id} className="row between" style={{ flexWrap: 'nowrap' }}>
                  <a href={`#/practice/${d.id}`} className="serif" style={{ color: 'var(--text)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.title}
                  </a>
                  <span className="badge">{findLanguage(d.lang).label.split(' ')[0]}</span>
                </li>
              ))}
            </ul>
          )}
          <a href="#/import?tab=paste" className="small">
            + Add text
          </a>
        </div>
      </section>
    </div>
  );
}

function ContinueMeta({ doc, progress }: { doc: Parameters<typeof docCompletion>[0]; progress?: Parameters<typeof docCompletion>[1] }) {
  const c = docCompletion(doc, progress);
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="small muted">
        {findLanguage(doc.lang).label} · {c.done} of {c.total} {progress?.level ?? 'sentence'}s practised
        {progress ? ` · at ${progress.level} ${progress.index + 1}` : ''}
      </div>
      <ProgressBar value={c.ratio} label="Document progress" />
    </div>
  );
}
