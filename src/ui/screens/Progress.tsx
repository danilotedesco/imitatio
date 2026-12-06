import { useState } from 'react';
import { addDays, isDue } from '../../core/review';
import { buildResearchExport, sessionsCsv } from '../../core/researchExport';
import { listDocs, listProgress, listReview, listSessions, listStats, localDate } from '../../storage/db';
import { updateSettings, useSettings } from '../../settings';
import { formatDuration, ProgressBar, useAsync } from '../components/common';
import { docCompletion } from '../docStats';

function download(name: string, type: string, content: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Progress() {
  const settings = useSettings();
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const { data } = useAsync(async () => {
    const [stats, docs, progress, sessions, review] = await Promise.all([listStats(), listDocs(), listProgress(), listSessions(), listReview()]);
    return { stats, docs, progress, sessions, review };
  }, []);
  if (!data) return <div className="page" aria-busy="true" />;

  const today = localDate();
  const byDate = new Map(data.stats.map((s) => [s.date, s]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i - 13);
    const s = byDate.get(date);
    const label = new Date(`${date}T12:00`).toLocaleDateString(undefined, { weekday: 'narrow' });
    return { date, label, ms: (s?.listenMs ?? 0) + (s?.speakMs ?? 0) };
  });
  const maxMs = Math.max(settings.dailyGoalMin * 60000, ...days.map((d) => d.ms));
  const todayStats = byDate.get(today);
  const todayMs = (todayStats?.listenMs ?? 0) + (todayStats?.speakMs ?? 0);
  const totals = data.stats.reduce(
    (a, s) => ({ listen: a.listen + s.listenMs, speak: a.speak + s.speakMs, segs: a.segs + s.segments, plays: a.plays + (s.plays ?? 0), rec: a.rec + (s.recordedMs ?? 0), reviews: a.reviews + (s.reviews ?? 0) }),
    { listen: 0, speak: 0, segs: 0, plays: 0, rec: 0, reviews: 0 },
  );
  const activeMs = data.sessions.reduce((a, s) => a + s.activeMs, 0);
  const since30 = addDays(today, -29);
  const practiceDays30 = new Set([...data.stats.filter((s) => s.date >= since30 && s.listenMs + s.speakMs > 0).map((s) => s.date), ...data.sessions.filter((s) => s.date >= since30).map((s) => s.date)]).size;
  const completed = data.docs.filter((d) => docCompletion(d, data.progress.find((p) => p.docId === d.id)).ratio >= 1).length;
  const history = [...data.stats].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const marks = { needs: 0, getting: 0, comfortable: 0 };
  for (const r of data.review) marks[r.status]++;
  const due = data.review.filter((r) => isDue(r, today)).length;
  const titles = new Map(data.docs.map((d) => [d.id, d.title]));
  const langs = new Map(data.docs.map((d) => [d.id, d.lang]));
  const reflections = data.sessions.filter((s) => s.selfReport && s.selfReport.confidence);

  function exportJson() {
    const out = buildResearchExport(data!.sessions, data!.stats, data!.review, langs, __APP_VERSION__);
    download(`imitatio-activity-${today}.json`, 'application/json', JSON.stringify(out, null, 1));
    setExportMsg(`Exported ${out.sessions.length} sessions and ${out.daily.length} days of activity (no texts, audio or recordings).`);
  }
  function exportCsv() {
    download(`imitatio-sessions-${today}.csv`, 'text/csv', sessionsCsv(data!.sessions, langs));
    setExportMsg(`Exported ${data!.sessions.length} sessions as CSV (no texts, audio or recordings).`);
  }

  return (
    <div className="page fade-in">
      <div className="page-head">
        <h1>Progress</h1>
        <label className="inline">
          Daily goal
          <select value={settings.dailyGoalMin} onChange={(e) => updateSettings({ dailyGoalMin: Number(e.target.value) })} style={{ width: 'auto' }}>
            {[5, 10, 15, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="card stack">
        <div className="row between">
          <h2>Today</h2>
          <span className="small muted">
            {formatDuration(todayMs)} of {settings.dailyGoalMin} min
          </span>
        </div>
        <ProgressBar value={todayMs / (settings.dailyGoalMin * 60000)} label="Daily goal" />
        <div className="days" role="img" aria-label={`Practice time, last 14 days: ${days.map((d) => `${d.date} ${formatDuration(d.ms)}`).join('; ')}`}>
          {days.map((d) => (
            <div className="col" key={d.date} title={`${d.date}: ${formatDuration(d.ms)}`}>
              <span className={`b ${d.ms ? '' : 'empty'}`} style={{ height: `${Math.max(2, (d.ms / maxMs) * 100)}%` }} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
        <p className="small muted">
          Practised on {practiceDays30} of the last 30 days. {due > 0 ? <a href="#/review">{due} marked segment{due === 1 ? '' : 's'} due for review.</a> : null}
        </p>
      </section>

      <h2 className="section-title">Measured</h2>
      <section className="grid-2">
        <div className="card stat">
          <span className="value">{formatDuration(totals.listen)}</span>
          <span className="label">Listening time: model audio actually played</span>
        </div>
        <div className="card stat">
          <span className="value">{data.sessions.length.toLocaleString()}</span>
          <span className="label">Practice sessions · {formatDuration(activeMs)} active (pauses excluded)</span>
        </div>
        <div className="card stat">
          <span className="value">{totals.plays.toLocaleString()}</span>
          <span className="label">Times a model segment was played</span>
        </div>
        <div className="card stat">
          <span className="value">{formatDuration(totals.rec)}</span>
          <span className="label">Your recorded speech</span>
        </div>
      </section>

      <h2 className="section-title">Estimated and counted</h2>
      <section className="grid-2">
        <div className="card stat">
          <span className="value">{formatDuration(totals.speak)}</span>
          <span className="label">Speaking-practice opportunity: your turns and shadowing. This is time you had to speak, not proof that you spoke.</span>
        </div>
        <div className="card stat">
          <span className="value">{totals.segs.toLocaleString()}</span>
          <span className="label">Segments practised (completions; repeating a segment counts again)</span>
        </div>
        <div className="card stat">
          <span className="value">
            {completed} / {data.docs.length}
          </span>
          <span className="label">Documents fully practised</span>
        </div>
        <div className="card stat">
          <span className="value">{data.review.length.toLocaleString()}</span>
          <span className="label">
            Marked segments: {marks.needs} need practice, {marks.getting} getting comfortable, {marks.comfortable} comfortable · {totals.reviews} review ratings
          </span>
        </div>
      </section>

      {data.sessions.length > 0 && (
        <section className="card stack">
          <h2>Recent sessions</h2>
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Document</th>
                <th>Modes</th>
                <th>Active</th>
                <th>Segments</th>
              </tr>
            </thead>
            <tbody>
              {data.sessions.slice(0, 12).map((s) => (
                <tr key={s.id}>
                  <td>{new Date(s.startedAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="ellipsis">{titles.get(s.docId) ?? 'Deleted document'}</td>
                  <td>
                    {s.guided ? 'guided · ' : ''}
                    {s.review ? 'review · ' : ''}
                    {s.modes.join(', ')}
                  </td>
                  <td>{formatDuration(s.activeMs)}</td>
                  <td>{s.segmentsCompleted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {reflections.length > 0 && (
        <section className="card stack">
          <h2>Your reflections</h2>
          <p className="small muted">How confident you felt speaking (1–5), as you reported it after sessions. These are your perceptions, not a measure of your level.</p>
          <div className="reflections" role="img" aria-label={`Self-reported confidence: ${reflections.slice(0, 20).map((s) => `${s.date} ${s.selfReport!.confidence}`).join('; ')}`}>
            {reflections
              .slice(0, 20)
              .reverse()
              .map((s) => (
                <span key={s.id} className="refl" style={{ height: `${s.selfReport!.confidence! * 20}%` }} title={`${s.date}: ${s.selfReport!.confidence}/5`} />
              ))}
          </div>
        </section>
      )}

      <section className="card stack">
        <h2>History</h2>
        {history.length === 0 ? (
          <p className="muted small">No practice recorded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Listening</th>
                <th>Speaking opportunity</th>
                <th>Segments</th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => (
                <tr key={s.date}>
                  <td>{new Date(`${s.date}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                  <td>{formatDuration(s.listenMs)}</td>
                  <td>{formatDuration(s.speakMs)}</td>
                  <td>{s.segments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="small muted">Imitatio measures time, repetitions and your own ratings. It does not score pronunciation, fluency or level.</p>
      </section>

      <section className="card stack" aria-labelledby="export-h">
        <h2 id="export-h">Export activity data</h2>
        <p className="small muted">
          For your own records, or for a study you have chosen to take part in. The export contains session times, modes, settings, counts and your optional reflections. It does not contain document titles, texts, audio or recordings. Nothing is sent anywhere: a file is saved on this device.
        </p>
        <div className="row">
          <button onClick={exportCsv} disabled={data.sessions.length === 0}>
            Sessions (CSV)
          </button>
          <button onClick={exportJson}>All activity (JSON)</button>
        </div>
        {exportMsg && (
          <p className="small" role="status">
            {exportMsg}
          </p>
        )}
      </section>
    </div>
  );
}
