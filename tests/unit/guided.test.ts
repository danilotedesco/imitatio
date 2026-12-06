import { describe, expect, it } from 'vitest';
import { activeStages, DEFAULT_GUIDED, moveStage, normalisePlan, PRESETS, stageSettings, updateStage } from '../../src/core/guided';
import { DEFAULT_PRACTICE } from '../../src/settings';

describe('guided practice plans', () => {
  it('default routine has the eight stages in the documented order', () => {
    expect(DEFAULT_GUIDED.stages.map((s) => s.id)).toEqual(['listen', 'read', 'repeat', 'shadow-slow', 'shadow', 'record', 'compare', 'mark']);
  });

  it('derives engine settings per stage without changing the learner’s saved settings', () => {
    const base = { ...DEFAULT_PRACTICE, record: true };
    const plan = PRESETS.beginner;
    const listen = stageSettings(plan.stages[0], plan, base);
    expect(listen).toMatchObject({ mode: 'listen', hideText: true, rate: 0.8, record: false });
    const read = stageSettings(plan.stages[1], plan, base);
    expect(read).toMatchObject({ mode: 'listen', hideText: false });
    const repeat = stageSettings(plan.stages[2], plan, base);
    expect(repeat).toMatchObject({ mode: 'repeat', repetitions: 2, autoAdvance: true });
    expect(repeat.wait.multiplier).toBe(2);
    const shadow = stageSettings(plan.stages[4], plan, base);
    expect(shadow).toMatchObject({ mode: 'shadow', rate: 0.85, record: true });
    expect(shadow.leadInSeconds).toBeGreaterThanOrEqual(1);
    expect(base).toEqual({ ...DEFAULT_PRACTICE, record: true });
  });

  it('keeps a manual pause choice in the repeat stage', () => {
    const base = { ...DEFAULT_PRACTICE, wait: { ...DEFAULT_PRACTICE.wait, mode: 'manual' as const } };
    expect(stageSettings(DEFAULT_GUIDED.stages[2], DEFAULT_GUIDED, base).wait.mode).toBe('manual');
  });

  it('stages can be skipped, reordered and edited; edits make the plan custom', () => {
    let p = updateStage(DEFAULT_GUIDED, 'listen', { enabled: false });
    expect(p.preset).toBe('custom');
    expect(activeStages(p)[0].id).toBe('read');
    p = moveStage(p, 'mark', -1);
    expect(p.stages.map((s) => s.id).slice(-2)).toEqual(['mark', 'compare']);
    expect(moveStage(p, 'listen', -1)).toBe(p); // already first
  });

  it('repairs stored plans: missing, duplicate or invalid stages and values', () => {
    const p = normalisePlan({ preset: 'custom', scope: 'nonsense' as never, multiplier: 99, stages: [
      { id: 'mark', enabled: true, rate: 9, repetitions: 0 },
      { id: 'mark', enabled: false, rate: 1, repetitions: 1 },
      { id: 'bogus' as never, enabled: true, rate: 1, repetitions: 1 },
    ] });
    expect(p.stages).toHaveLength(8);
    expect(p.stages[0]).toEqual({ id: 'mark', enabled: true, rate: 1.5, repetitions: 1 });
    expect(p.multiplier).toBe(5);
    expect(p.scope).toBe('paragraph');
    expect(normalisePlan(undefined)).toEqual(DEFAULT_GUIDED);
  });
});
