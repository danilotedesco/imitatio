import { useMemo, useState } from 'react';
import { addDays, daysBetween, isDue, REVIEW_INTERVALS, reschedule, sortForReview, STATUS_LABEL } from '../../core/review';
import type { ImitatioDoc, ReviewItem, ReviewStatus } from '../../core/types';
import { findLanguage } from '../../core/languages';
import { deleteReview, listDocs, listReview, localDate, putReview } from '../../storage/db';
import { setMark } from '../../storage/marks';
import { Icon } from '../components/Icon';
import { MarkControl, useAsync } from '../components/common';

type Filter = 'due' | 'all' | ReviewStatus;

function dueLabel(item: ReviewItem, today: string): string {
  const d = daysBetween(today, item.due);
  if (d < 0) return d === -1 ? 'due since yesterday' : `due since ${-d} days`;
  if (d === 0) return 'due today';
  if (d === 1) return 'due tomorrow';
  return `due in ${d} days`;
}

export function Review() {
  const today = localDate();
  const { data, reload, error } = useAsync(async () => {
    const [items, docs] = await Promise.all([listReview(), listDocs()]);
    return { items, docs: new Map(docs.map((d) => [d.id, d] as [string, ImitatioDoc])) };
  }, []);
  const [filter, setFilter] = useState<Filter>('due');
  const [docFilter, setDocFilter] = useState<string>('');
  const [busy, setBusy] = useState<string | null>(null);

  const grouped = useMemo(() => {
    if (!data) return [];
    const items = sortForReview(data.items, today).filter((it) => {
      if (docFilter && it.docId !== docFilter) return false;
      if (filter === 'due') return isDue(it, today);
      if (filter === 'all') return true;
      return it.status === filter;
    });
    const g = new Map<string, ReviewItem[]>();
    for (const it of items) g.set(it.docId, [...(g.get(it.docId) ?? []), it]);
    return [...g.entries()];
  }, [data, filter, docFilter, today]);

  if (error) return <div className="page"><p className="notice error">The review queue could not be opened: {error.message}</p></div>;
  if (!data) return <div className="page" aria-busy="true" />;
  const dueCount = data.items.filter((it) => isDue(it, today)).length;
  const docsWithItems = [...new Set(data.items.map((i) => i.docId))];

  async function act(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
      reload();
    }
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div>
          <h1>Review</h1>
          <p className="muted small">
            {dueCount === 0 ? 'Nothing is due today.' : `${dueCount} marked segment${dueCount === 1 ? '' : 's'} due today.`} Marked segments come back after {REVIEW_INTERVALS.join(', ')} days, depending on how they feel to you.{' '}
            <a href="#/about">How this works</a>
          </p>
        </div>
      </div>

      {data.items.length === 0 ? (
        <div className="card flat stack" style={{ alignItems: 'flex-start' }}>
          <p>No marked segments yet.</p>
          <p className="muted small">While practising, mark a segment as “Needs practice”, “Getting comfortable” or “Comfortable”. Marked segments return here on later days so practice is spread over time.</p>
        </div>
      ) : (
        <>
          <div className="row">
            <div className="segmented wrap" role="group" aria-label="Show">
              {(
                [
                  ['due', 'Due'],
                  ['all', 'All'],
                  ['needs', STATUS_LABEL.needs],
                  ['getting', STATUS_LABEL.getting],
                  ['comfortable', STATUS_LABEL.comfortable],
                ] as [Filter, string][]
              ).map(([f, l]) => (
                <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {l}
                </button>
              ))}
            </div>
            {docsWithItems.length > 1 && (
              <select aria-label="Document" value={docFilter} onChange={(e) => setDocFilter(e.target.value)} style={{ width: 'auto' }}>
                <option value="">All documents</option>
                {docsWithItems.map((id) => (
                  <option key={id} value={id}>
                    {data.docs.get(id)?.title ?? 'Deleted document'}
                  </option>
                ))}
              </select>
            )}
          </div>
          {grouped.length === 0 && <p className="muted">No segments match this filter.</p>}
          {grouped.map(([docId, items]) => {
            const doc = data.docs.get(docId);
            const due = items.filter((i) => isDue(i, today)).length;
            return (
              <section key={docId} className="card stack" aria-label={doc?.title ?? 'Deleted document'}>
                <div className="row between">
                  <div>
                    <h2 className="serif" style={{ fontWeight: 500 }}>
                      {doc?.title ?? 'Deleted document'}
                    </h2>
                    <span className="small muted">{findLanguage(items[0].lang).label}</span>
                  </div>
                  {doc && due > 0 && (
                    <a className="btn btn-primary" href={`#/practice/${docId}?review=1`}>
                      <Icon name="play" size={14} /> Practise {due} due
                    </a>
                  )}
                </div>
                <ul className="review-list">
                  {items.map((it) => (
                    <li key={it.key} data-testid="review-item">
                      <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                        <span className="serif">{it.text}</span>
                        <span className="small muted">
                          {dueLabel(it, today)} · rated on {it.reviews} day{it.reviews === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        <MarkControl compact status={it.status} onChange={(s) => act(it.key, () => (s ? setMark(it.docId, { id: it.segId, text: it.text, prompt: it.prompt, clip: it.clip }, it.lang, s) : deleteReview(it.key)))} />
                        {!isDue(it, today) && (
                          <button className="ghost small" disabled={busy === it.key} onClick={() => act(it.key, () => putReview(reschedule(it, today)))}>
                            Review today
                          </button>
                        )}
                        {isDue(it, today) && (
                          <button className="ghost small" disabled={busy === it.key} onClick={() => act(it.key, () => putReview(reschedule(it, addDays(today, 1))))}>
                            Postpone a day
                          </button>
                        )}
                        <button className="ghost icon-btn" aria-label={`Remove “${it.text.slice(0, 40)}” from review`} title="Remove from review" disabled={busy === it.key} onClick={() => act(it.key, () => deleteReview(it.key))}>
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
      <p className="small muted">Ratings are your own judgement of how a segment feels. They are not a pronunciation score.</p>
    </div>
  );
}
