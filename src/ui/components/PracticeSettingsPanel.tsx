import type { PracticeSettings, WaitMode } from '../../core/types';
import { updatePractice } from '../../settings';

function Num({ label, value, onChange, min, max, step = 0.5, suffix = 's' }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; suffix?: string }) {
  return (
    <label className="inline" style={{ justifyContent: 'space-between' }}>
      <span>{label}</span>
      <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
        <input
          type="number"
          aria-label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (!Number.isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
          }}
        />
        <span className="small muted" style={{ width: 14 }}>
          {suffix}
        </span>
      </span>
    </label>
  );
}

export function PracticeSettingsPanel({ s, hasPrompts = true, onRecordToggle, micError, onLevel }: { s: PracticeSettings; hasPrompts?: boolean; onRecordToggle?: (on: boolean) => void; micError?: string | null; onLevel?: (level: PracticeSettings['level']) => void }) {
  const w = s.wait;
  return (
    <div className="panel">
      <fieldset>
        <legend>Units and speed</legend>
        <label>
          Split text into
          <select value={s.level} onChange={(e) => (onLevel ? onLevel(e.target.value as PracticeSettings['level']) : updatePractice({ level: e.target.value as PracticeSettings['level'] }))}>
            <option value="phrase">Phrases (short chunks)</option>
            <option value="sentence">Sentences</option>
            <option value="paragraph">Paragraphs</option>
          </select>
        </label>
        <label>
          Speaking speed: {s.rate.toFixed(2)}×
          <input type="range" min={0.5} max={1.5} step={0.05} value={s.rate} onChange={(e) => updatePractice({ rate: Number(e.target.value) })} />
        </label>
        <div className="row" style={{ gap: 6 }} role="group" aria-label="Speed steps">
          {[0.75, 0.85, 1].map((r) => (
            <button key={r} type="button" className="small chip" aria-pressed={s.rate === r} onClick={() => updatePractice({ rate: r })}>
              {r === 0.75 ? 'Slow' : r === 0.85 ? 'Comfortable' : 'Voice default'} ({r}×)
            </button>
          ))}
        </div>
        <p className="small muted">1.0× is each voice’s own default speed; voices and devices differ, so choose by ear.</p>
        {s.mode !== 'listen' && <Num label="Plays per segment" value={s.repetitions} onChange={(v) => updatePractice({ repetitions: Math.round(v) })} min={1} max={10} step={1} suffix="×" />}
      </fieldset>

      {s.mode === 'repeat' && (
        <fieldset>
          <legend>Your turn (pause to repeat)</legend>
          <label>
            Pause length
            <select value={w.mode} onChange={(e) => updatePractice({ wait: { ...w, mode: e.target.value as WaitMode } })}>
              <option value="proportional">Adaptive — based on audio length</option>
              <option value="fixed">Fixed number of seconds</option>
              <option value="manual">Manual — wait until I continue</option>
            </select>
          </label>
          {w.mode === 'fixed' && <Num label="Seconds" value={w.fixedSeconds} onChange={(v) => updatePractice({ wait: { ...w, fixedSeconds: v } })} min={0} max={60} />}
          {w.mode === 'proportional' && (
            <>
              <Num label="Audio length ×" value={w.multiplier} onChange={(v) => updatePractice({ wait: { ...w, multiplier: v } })} min={0.5} max={5} step={0.1} suffix="×" />
              <Num label="Time to get started" value={w.prepSeconds ?? 0} onChange={(v) => updatePractice({ wait: { ...w, prepSeconds: v } })} min={0} max={5} step={0.25} />
              <Num label="Minimum" value={w.minSeconds} onChange={(v) => updatePractice({ wait: { ...w, minSeconds: v } })} min={0} max={30} />
              <Num label="Maximum" value={w.maxSeconds} onChange={(v) => updatePractice({ wait: { ...w, maxSeconds: Math.max(v, w.minSeconds) } })} min={1} max={120} />
              <p className="small muted">Pause = audio length × {w.multiplier} + {w.prepSeconds ?? 0} s, kept between {w.minSeconds} and {w.maxSeconds} s. During your turn, “+5 s” adds time.</p>
            </>
          )}
          <label className="inline">
            <input type="checkbox" checked={s.cues} onChange={(e) => updatePractice({ cues: e.target.checked })} /> Soft tone when it is my turn
          </label>
        </fieldset>
      )}

      {s.mode === 'shadow' && (
        <fieldset>
          <legend>Shadowing</legend>
          <Num label="Get-ready countdown" value={s.leadInSeconds} onChange={(v) => updatePractice({ leadInSeconds: v })} min={0} max={10} />
          <Num label="Pause between plays" value={s.shadowGapSeconds} onChange={(v) => updatePractice({ shadowGapSeconds: v })} min={0} max={20} />
          <p className="small muted">Speak along with the voice while it plays, a little behind it. Use headphones when recording, otherwise the microphone also picks up the voice.</p>
        </fieldset>
      )}

      <fieldset>
        <legend>Flow</legend>
        <label className="inline">
          <input type="checkbox" checked={s.autoAdvance} onChange={(e) => updatePractice({ autoAdvance: e.target.checked })} /> Move to the next segment automatically
        </label>
        {s.autoAdvance && <Num label="Pause between segments" value={s.gapSeconds} onChange={(v) => updatePractice({ gapSeconds: v })} min={0} max={30} step={0.1} />}
        {hasPrompts && (
          <label className="inline">
            <input type="checkbox" checked={s.speakPrompt} onChange={(e) => updatePractice({ speakPrompt: e.target.checked })} /> Speak the prompt first (CSV pairs)
          </label>
        )}
        <label className="inline">
          <input type="checkbox" checked={s.hideText} onChange={(e) => updatePractice({ hideText: e.target.checked })} /> Hide the text (immersion)
        </label>
      </fieldset>

      {s.mode !== 'listen' && onRecordToggle && (
        <fieldset>
          <legend>Recording</legend>
          <label className="inline">
            <input type="checkbox" checked={s.record} onChange={(e) => onRecordToggle(e.target.checked)} /> Record me during {s.mode === 'repeat' ? 'my turn' : 'shadowing'}
          </label>
          <p className="small muted">The microphone is used only while practice runs and is switched off when you pause. Recordings stay on this device; only the latest take of each segment is kept; delete them any time.</p>
          {micError && <p className="notice error small">{micError}</p>}
        </fieldset>
      )}
    </div>
  );
}
