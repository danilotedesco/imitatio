import { listDocs, listProgress, listStats, localDate } from '../../storage/db';
import { updateSettings, useSettings } from '../../settings';
import { formatDuration, ProgressBar, useAsync } from '../components/common';
import { docCompletion } from '../docStats';

export function Progress() {
  const settings = useSettings();
  const { data } = useAsync(async () => {
    const [stats, docs, progress] = await Promise.all([listStats(), listDocs(), listProgress()]);
    return { stats, docs, progress };
  }, []);
  if (!data) return <div className="page" aria-busy="true" />;

  const byDate = new Map(data.stats.map((s) => [s.date, s]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const t = Date.now() - (13 - i) * 86400000;
    const date = localDate(t);
    const s = byDate.get(date);
    return { date, label: new Date(t).toLocaleDateString(undefined, { weekday: 'narrow' }), ms: (s?.listenMs ?? 0) + (s?.speakMs ?? 0) };
  });
  const maxMs = Math.max(settings.dailyGoalMin * 60000, ...days.map((d) => d.ms));
  const today = byDate.get(localDate());
  const todayMs = (today?.listenMs ?? 0) + (today?.speakMs ?? 0);
  const totals = data.stats.reduce((a, s) => ({ listen: a.listen + s.listenMs, speak: a.speak + s.speakMs, segs: a.segs + s.segments }), { listen: 0, speak: 0, segs: 0 });
  const completed = data.docs.filter((d) => docCompletion(d, data.progress.find((p) => p.docId === d.id)).ratio >= 1).length;
  const history = [...data.stats].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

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
        <div className="days" aria-label="Practice time, last 14 days">
          {days.map((d) => (
            <div className="col" key={d.date} title={`${d.date}: ${formatDuration(d.ms)}`}>
              <span className={`b ${d.ms ? '' : 'empty'}`} style={{ height: `${Math.max(2, (d.ms / maxMs) * 100)}%` }} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="grid-2">
        <div className="card stat">
          <span className="value">{formatDuration(totals.listen)}</span>
          <span className="label">Listening time (all time)</span>
        </div>
        <div className="card stat">
          <span className="value">{formatDuration(totals.speak)}</span>
          <span className="label">Speaking-practice time: your turns and shadowing</span>
        </div>
        <div className="card stat">
          <span className="value">{totals.segs.toLocaleString()}</span>
          <span className="label">Segments practised</span>
        </div>
        <div className="card stat">
          <span className="value">
            {completed} / {data.docs.length}
          </span>
          <span className="label">Documents fully practised</span>
        </div>
      </section>

      <section className="card stack">
        <h2>History</h2>
        {history.length === 0 ? (
          <p className="muted small">No practice recorded yet.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr className="muted small" style={{ textAlign: 'left' }}>
                <th style={{ fontWeight: 500, padding: '6px 0' }}>Day</th>
                <th style={{ fontWeight: 500 }}>Listening</th>
                <th style={{ fontWeight: 500 }}>Speaking</th>
                <th style={{ fontWeight: 500 }}>Segments</th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => (
                <tr key={s.date} style={{ borderTop: '1px solid var(--border)' }}>
                  <td style={{ padding: '7px 0' }}>{new Date(`${s.date}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                  <td>{formatDuration(s.listenMs)}</td>
                  <td>{formatDuration(s.speakMs)}</td>
                  <td>{s.segments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="small muted">Imitatio measures time and repetitions only. It does not score pronunciation.</p>
      </section>
    </div>
  );
}
