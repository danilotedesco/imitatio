import { useEffect, useMemo, useState } from 'react';
import { autoAlign, buildBilingual, joinRows, moveSentence, rowStatuses, splitRow, storedAlignment, type Bead, type RowStatus } from '../../core/align';
import { languageLabel, textDirection } from '../../core/languages';
import type { ImitatioDoc } from '../../core/types';
import { getDoc, saveDoc } from '../../storage/db';
import { Icon } from '../components/Icon';

const STATUS_LABEL: Record<RowStatus, string> = { confirmed: 'Checked', auto: 'Automatic', approximate: 'To check', unmatched: 'No match' };

const sameBeads = (a: Bead[], b: Bead[]) => a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);

/**
 * Sentence-by-sentence view of a document and its translation. Each row pairs
 * practice sentences with the translation sentences that match them; the learner
 * can move a sentence to the row above or below, join rows or split a row.
 */
export function AlignEditor({ id }: { id: string }) {
  const [doc, setDoc] = useState<ImitatioDoc | null | undefined>(undefined);
  const [beads, setBeads] = useState<Bead[] | null>(null);
  const [onlyCheck, setOnlyCheck] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  /** "Reset to automatic" was chosen: saving removes the corrected alignment. */
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDoc(id).then((d) => setDoc(d ?? null), (e) => setError(String(e)));
  }, [id]);

  const base = useMemo(() => (doc ? buildBilingual(doc) : null), [doc]);
  const map = useMemo(() => (doc && base ? (beads ? buildBilingual(doc, beads) : base) : null), [doc, base, beads]);
  const auto = useMemo(() => (base ? autoAlign(base.target, base.ref) : null), [base]);

  if (doc === undefined) return <div className="page" aria-busy="true" />;
  if (!doc || !map || !base || !auto)
    return (
      <div className="page stack">
        <p className="notice">{doc ? 'This document has no translation yet. Add one in Edit text.' : 'This document no longer exists.'}</p>
        <a href={doc ? `#/doc/${doc.id}` : '#/library'}>{doc ? 'Edit text' : 'Back to library'}</a>
      </div>
    );

  const current = beads ?? map.beads;
  const dirty = (beads !== null && !sameBeads(beads, base.beads)) || (resetting && base.manual);
  const edit = (next: Bead[], reset = false) => {
    setBeads(next);
    setResetting(reset);
    setSaved(null);
  };
  // While editing, rows already confirmed keep their state only if nothing moved.
  const status = beads ? rowStatuses({ ...map, checked: map.rows.map(() => false) }) : rowStatuses(map);
  const flagged = status.map((st) => st === 'approximate' || st === 'unmatched');
  const nCheck = flagged.filter(Boolean).length;
  const allConfirmed = !beads && status.every((st) => st === 'confirmed');
  const tLang = languageLabel(doc.lang);
  const rLang = languageLabel(map.lang);

  async function save() {
    if (!doc || !map) return;
    const { alignment: _old, ...tr } = doc.translation!;
    // Saving confirms every row; "Reset to automatic" then save goes back to the automatic alignment.
    const toAuto = resetting && sameBeads(current, auto!);
    const next: ImitatioDoc = { ...doc, translation: toAuto ? tr : { ...tr, alignment: storedAlignment(map, current, current.map(() => true)) } };
    try {
      await saveDoc(next);
      setDoc(next);
      setBeads(null);
      setResetting(false);
      setSaved(toAuto ? 'Saved. The automatic alignment is used. Its uncertain rows are marked “To check” again.' : 'Saved. Every row is marked as checked, and practice uses this alignment.');
    } catch (e) {
      setError(`Could not save: ${(e as Error).message}`);
    }
  }

  return (
    <div className="page page-wide fade-in">
      <div className="page-head">
        <div>
          <a href={`#/doc/${doc.id}`} className="small">
            ← Edit text
          </a>
          <h1>Check alignment</h1>
          <p className="muted small">{doc.title}</p>
        </div>
        <div className="row">
          <a className="btn" href={`#/practice/${doc.id}`}>
            <Icon name="play" size={14} /> Practice
          </a>
          <button className="primary" onClick={save} disabled={!dirty && allConfirmed} data-testid="save-alignment">
            {dirty ? 'Save alignment' : 'Mark all rows as checked'}
          </button>
        </div>
      </div>
      {error && <p className="notice error">{error}</p>}
      {saved && (
        <p className="notice" role="status">
          {saved}
        </p>
      )}
      {map.stale && !beads && <p className="notice warn small">One of the texts changed after you corrected the alignment, and your corrections could not be carried over, so the texts were aligned again automatically. Check the rows below.</p>}
      {map.remapped && !beads && (
        <p className="notice warn small" data-testid="remapped-notice">
          One of the texts changed after you corrected the alignment. Your corrections were kept where the sentences are unchanged; the rows around the change were aligned again automatically and are marked “To check”.
        </p>
      )}
      <section className="card flat stack">
        <p className="small">
          Each row pairs sentences of the practice text with the part of the translation that means the same. Translations often join or split sentences, so a row can hold more than one sentence on either side. If a sentence is in the wrong row, move it with the arrows.
        </p>
        <div className="row between">
          <div className="segmented" role="group" aria-label="Rows shown">
            <button aria-pressed={!onlyCheck} onClick={() => setOnlyCheck(false)}>
              All rows ({map.rows.length})
            </button>
            <button aria-pressed={onlyCheck} onClick={() => setOnlyCheck(true)}>
              To check ({nCheck})
            </button>
          </div>
          <button className="ghost small" onClick={() => edit(auto, true)} disabled={sameBeads(current, auto) && !map.manual}>
            <Icon name="repeat" size={15} /> Reset to automatic
          </button>
        </div>
        <p className="small muted">
          {map.manual && !beads ? 'Your corrected alignment is in use. ' : ''}“To check” shows rows that the automatic method is unsure of: sentences grouped differently, lengths that differ a lot, or a sentence with no match. They are often correct. Saving marks every row as checked.
        </p>
      </section>
      <ol className="align-list" aria-label="Alignment rows">
        <li className="align-head" aria-hidden="true">
          <span>{tLang}</span>
          <span>{rLang}</span>
        </li>
        {map.rows.map((row, i) => {
          if (onlyCheck && !flagged[i]) return null;
          const nT = row.t1 - row.t0;
          const nR = row.r1 - row.r0;
          const side = (which: 'target' | 'ref') => {
            const n = which === 'target' ? nT : nR;
            const name = which === 'target' ? 'practice' : 'translation';
            return (
              <div className="align-tools" role="group" aria-label={`Row ${i + 1}, ${name} side`}>
                <button className="ghost icon-btn small-icon" disabled={i === 0 || n === 0} onClick={() => edit(moveSentence(current, i, which, 'up'))} aria-label={`Move the first ${name} sentence of row ${i + 1} to the row above`} title="Move first sentence up">
                  <Icon name="up" size={16} />
                </button>
                <button className="ghost icon-btn small-icon" disabled={n === 0} onClick={() => edit(moveSentence(current, i, which, 'down'))} aria-label={`Move the last ${name} sentence of row ${i + 1} to the row below`} title="Move last sentence down">
                  <Icon name="down" size={16} />
                </button>
              </div>
            );
          };
          return (
            <li key={`${row.t0}-${row.r0}-${i}`} className={`align-row ${flagged[i] ? 'flag' : ''}`} data-testid="align-row" data-status={status[i]}>
              <div className="align-cell target" lang={doc.lang}>
                <span className="row-num" aria-label={`Row ${i + 1}`}>
                  {i + 1}
                </span>
                {nT === 0 ? <em className="muted small">No practice sentence</em> : map.target.slice(row.t0, row.t1).map((s) => <span key={s.id} className="align-sent">{s.text}</span>)}
                {side('target')}
              </div>
              <div className="align-cell ref" lang={map.lang} dir={textDirection(map.lang)}>
                {nR === 0 ? <em className="muted small">No translation</em> : map.ref.slice(row.r0, row.r1).map((s) => <span key={s.id} className="align-sent">{s.text}</span>)}
                {side('ref')}
              </div>
              <div className="align-actions">
                <span className={`small row-status ${status[i]}`}>
                  {nT}–{nR} · {STATUS_LABEL[status[i]]}
                </span>
                {(nT > 1 || nR > 1 || (nT === 1 && nR === 1)) && (
                  <button className="ghost small" onClick={() => edit(splitRow(current, i))} title="Split this row after its first sentence">
                    <Icon name="split" size={15} /> Split
                  </button>
                )}
                {i < map.rows.length - 1 && (
                  <button className="ghost small" onClick={() => edit(joinRows(current, i))} title="Join this row with the next one">
                    <Icon name="join" size={15} /> Join with next
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {dirty && (beads !== null || resetting) && (
        <div className="row sticky-save">
          <button className="primary" onClick={save}>
            Save alignment
          </button>
          <button
            className="ghost"
            onClick={() => {
              setBeads(null);
              setResetting(false);
            }}
          >
            Discard changes
          </button>
        </div>
      )}
    </div>
  );
}
