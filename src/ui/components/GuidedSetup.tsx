import { moveStage, PRESETS, STAGE_INFO, updateStage, type GuidedPlan, type GuidedPreset } from '../../core/guided';
import { Icon } from './Icon';

const PRESET_LABEL: Record<GuidedPreset, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', custom: 'Custom' };
const RATES = [0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.2];

export function GuidedSetup({ plan, isAudio, onChange, onStart, onCancel }: { plan: GuidedPlan; isAudio: boolean; onChange: (p: GuidedPlan) => void; onStart: () => void; onCancel: () => void }) {
  const enabled = plan.stages.filter((s) => s.enabled).length;
  return (
    <section className="card stack guided-setup" aria-labelledby="guided-h">
      <div className="row between">
        <h2 id="guided-h">Guided routine</h2>
        <button className="ghost small" onClick={onCancel}>
          Close
        </button>
      </div>
      <p className="small muted">
        A step-by-step routine over one passage, starting where you are now. Turn steps on or off, change their order and speed. You can skip a step or end the routine at any time.
      </p>
      <div className="grid-2">
        <label>
          Starting point
          <select
            value={plan.preset}
            onChange={(e) => {
              const p = e.target.value as GuidedPreset;
              if (p !== 'custom') onChange({ ...PRESETS[p], scope: plan.scope });
              else onChange({ ...plan, preset: 'custom' });
            }}
          >
            {(Object.keys(PRESET_LABEL) as GuidedPreset[]).map((p) => (
              <option key={p} value={p}>
                {PRESET_LABEL[p]}
              </option>
            ))}
          </select>
        </label>
        {!isAudio && (
          <label>
            Passage
            <select value={plan.scope} onChange={(e) => onChange({ ...plan, scope: e.target.value as GuidedPlan['scope'] })}>
              <option value="paragraph">The current paragraph</option>
              <option value="section">The current chapter or section</option>
            </select>
          </label>
        )}
      </div>
      <p className="small muted">
        The starting points only change speeds, repetitions and pause length. They are practical defaults, not a test of your level; adjust them freely.
      </p>
      <ol className="stage-list">
        {plan.stages.map((s, i) => {
          const info = STAGE_INFO[s.id];
          return (
            <li key={s.id} className={s.enabled ? '' : 'off'}>
              <label className="inline">
                <input type="checkbox" checked={s.enabled} onChange={(e) => onChange(updateStage(plan, s.id, { enabled: e.target.checked }))} />
                <span>{info.title}</span>
              </label>
              <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                {info.engine && (
                  <select aria-label={`Speed for ${info.title}`} value={s.rate} onChange={(e) => onChange(updateStage(plan, s.id, { rate: Number(e.target.value) }))} style={{ width: 'auto' }}>
                    {[...new Set([...RATES, s.rate])].sort((a, b) => a - b).map((r) => (
                      <option key={r} value={r}>
                        {r}×
                      </option>
                    ))}
                  </select>
                )}
                {s.id === 'repeat' && (
                  <select aria-label="Plays per segment in Repeat" value={s.repetitions} onChange={(e) => onChange(updateStage(plan, s.id, { repetitions: Number(e.target.value) }))} style={{ width: 'auto' }}>
                    {[1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n}× each
                      </option>
                    ))}
                  </select>
                )}
                <button className="ghost icon-btn small-icon" disabled={i === 0} onClick={() => onChange(moveStage(plan, s.id, -1))} aria-label={`Move ${info.title} earlier`}>
                  ↑
                </button>
                <button className="ghost icon-btn small-icon" disabled={i === plan.stages.length - 1} onClick={() => onChange(moveStage(plan, s.id, 1))} aria-label={`Move ${info.title} later`}>
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="row">
        <button className="primary" disabled={enabled === 0} onClick={onStart}>
          <Icon name="play" size={14} /> Start routine
        </button>
        <button className="ghost" onClick={() => onChange(PRESETS.intermediate)}>
          Reset
        </button>
      </div>
    </section>
  );
}
