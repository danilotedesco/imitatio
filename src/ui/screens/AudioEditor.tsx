import { useEffect, useRef, useState } from 'react';
import { fmtTime, mergeWithNext, normaliseClips, splitAt } from '../../core/clips';
import type { AudioClip, ImitatioDoc } from '../../core/types';
import { deleteDoc, getDoc, getMedia, saveDoc } from '../../storage/db';
import { navigate } from '../../router';
import { Icon } from '../components/Icon';
import { LanguageSelect } from '../components/common';


/**
 * Manual segmentation of an imported recording. The learner listens and taps
 * "Split here"; start and end times can be fine-tuned and each segment can be
 * given a transcript. Nothing is aligned or transcribed automatically.
 */
export function AudioEditor({ id }: { id: string }) {
  const [doc, setDoc] = useState<ImitatioDoc | null | undefined>(undefined);
  const [url, setUrl] = useState<string | null>(null);
  const [clips, setClips] = useState<AudioClip[]>([]);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const stopAt = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    let u: string | null = null;
    (async () => {
      const d = await getDoc(id);
      if (!alive) return;
      if (!d || d.source.kind !== 'audio') return setDoc(null);
      const m = await getMedia(id);
      if (!alive) return;
      setDoc(d);
      setClips(d.clips ?? []);
      setDuration(d.media?.durationSec ?? 0);
      if (m) {
        u = URL.createObjectURL(m.blob);
        setUrl(u);
      } else setMsg({ kind: 'error', text: 'The audio file is missing on this device (a backup without audio does not contain it). Restore a complete backup, or delete this document and import the file again.' });
    })();
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);

  if (doc === undefined) return <div className="page" aria-busy="true" />;
  if (doc === null)
    return (
      <div className="page">
        <p className="notice error">This audio document no longer exists.</p>
        <a href="#/library">Back to library</a>
      </div>
    );

  const change = (c: AudioClip[]) => {
    setClips(c);
    setDirty(true);
    setMsg(null);
  };

  function playRange(start: number, end: number) {
    const a = audio.current;
    if (!a) return;
    a.currentTime = start;
    stopAt.current = end;
    void a.play();
  }

  async function save(go?: boolean) {
    const d = doc!;
    const norm = normaliseClips(clips, duration || Infinity);
    try {
      await saveDoc({ ...d, clips: norm, media: d.media ? { ...d.media, durationSec: duration || d.media.durationSec } : d.media });
      setClips(norm);
      setDirty(false);
      setMsg({ kind: 'ok', text: `Saved ${norm.length} segment${norm.length === 1 ? '' : 's'}.` });
      if (go) navigate(`/practice/${d.id}`);
    } catch (e) {
      setMsg({ kind: 'error', text: `Could not save: ${(e as Error).message}` });
    }
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <a href="#/library" className="small">
            ← Library
          </a>
          <h1>Audio segments</h1>
        </div>
        <div className="row">
          <button onClick={() => save(true)} disabled={clips.length === 0}>
            <Icon name="play" size={14} /> Save and practise
          </button>
          <button className="primary" onClick={() => save()} disabled={!dirty}>
            Save
          </button>
        </div>
      </div>
      {msg && (
        <p className={`notice ${msg.kind === 'error' ? 'error' : ''}`} role="status">
          {msg.text}
        </p>
      )}
      <section className="card stack">
        <div className="grid-2">
          <label>
            Title
            <input type="text" value={doc.title} onChange={(e) => (setDoc({ ...doc, title: e.target.value }), setDirty(true))} />
          </label>
          <LanguageSelect value={doc.lang} onChange={(lang) => (setDoc({ ...doc, lang }), setDirty(true))} label="Language of the recording" />
        </div>
        {url && (
          <audio
            ref={audio}
            src={url}
            controls
            preload="metadata"
            style={{ width: '100%' }}
            onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setTime(t);
              if (stopAt.current !== null && t >= stopAt.current) {
                e.currentTarget.pause();
                stopAt.current = null;
              }
            }}
            onPause={() => (stopAt.current = null)}
          />
        )}
        <div className="row">
          <span className="small muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {fmtTime(time)} / {fmtTime(duration)}
          </span>
          <button className="primary" onClick={() => change(splitAt(clips, audio.current?.currentTime ?? time, duration))} disabled={!duration}>
            <Icon name="scissors" size={16} /> Split here
          </button>
          <button className="ghost small" onClick={() => audio.current && (audio.current.currentTime = Math.max(0, audio.current.currentTime - 2))}>
            −2 s
          </button>
        </div>
        <p className="small muted">
          Play the recording and press <strong>Split here</strong> at the end of each phrase or sentence. Fine-tune times below, delete parts you do not want to practise (for example silence or an introduction), and optionally type what is said. Imitatio does not transcribe or align audio automatically.
        </p>
      </section>

      {clips.length > 0 && (
        <section className="card stack" aria-label="Segments">
          <ol className="clip-list">
            {clips.map((c, i) => (
              <li key={`${c.start}-${c.end}-${i}`} data-testid="clip">
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <button className="icon-btn ghost" aria-label={`Play segment ${i + 1}`} onClick={() => playRange(c.start, c.end)}>
                    <Icon name="play" size={16} />
                  </button>
                  <label className="inline small">
                    Start
                    <input type="number" step={0.1} min={0} value={c.start} aria-label={`Start of segment ${i + 1} (seconds)`} onChange={(e) => change(clips.map((x, j) => (j === i ? { ...x, start: Number(e.target.value) } : x)))} />
                  </label>
                  <label className="inline small">
                    End
                    <input type="number" step={0.1} min={0} value={c.end} aria-label={`End of segment ${i + 1} (seconds)`} onChange={(e) => change(clips.map((x, j) => (j === i ? { ...x, end: Number(e.target.value) } : x)))} />
                  </label>
                  {i < clips.length - 1 && (
                    <button className="ghost small" onClick={() => change(mergeWithNext(clips, i))}>
                      Join with next
                    </button>
                  )}
                  <button className="ghost icon-btn" aria-label={`Delete segment ${i + 1}`} onClick={() => change(clips.filter((_, j) => j !== i))}>
                    <Icon name="trash" size={16} />
                  </button>
                </div>
                <input type="text" placeholder="What is said (optional)" aria-label={`Transcript of segment ${i + 1}`} value={c.text ?? ''} onChange={(e) => change(clips.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card flat row between">
        <span className="small muted">
          {doc.media ? `${(doc.media.size / 1048576).toFixed(1)} MB stored on this device. ` : ''}Only the complete backup (Settings) includes audio files.
        </span>
        {confirmDelete ? (
          <span className="row">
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
          </span>
        ) : (
          <button className="danger" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" size={16} /> Delete document
          </button>
        )}
      </section>
    </div>
  );
}
