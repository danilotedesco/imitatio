import type { PracticeSettings } from './types';

/**
 * Guided practice: an optional, customisable routine over one passage
 * (a paragraph or a section), built on the ordinary practice engine.
 *
 *   1 Listen          — listen to the passage without the text
 *   2 Read along      — listen again while reading
 *   3 Repeat          — listen and repeat, segment by segment
 *   4 Shadow (slower) — speak along at a comfortable speed
 *   5 Shadow          — speak along at a more natural speed
 *   6 Record          — read the passage aloud on your own, recorded
 *   7 Listen back     — compare the model with your recording
 *   8 Mark            — mark segments that need more practice
 *
 * Preset speeds, repetitions and pause multipliers are practical starting
 * points chosen by the developers. They are not validated optimal learning
 * parameters and do not determine or imply a proficiency level (e.g. CEFR).
 */
export type GuidedStageId = 'listen' | 'read' | 'repeat' | 'shadow-slow' | 'shadow' | 'record' | 'compare' | 'mark';
export type GuidedPreset = 'beginner' | 'intermediate' | 'advanced' | 'custom';
export type GuidedScope = 'paragraph' | 'section';

export interface GuidedStage {
  id: GuidedStageId;
  enabled: boolean;
  /** Speech rate for this stage (engine stages). */
  rate: number;
  /** Plays per segment (repeat / shadow stages). */
  repetitions: number;
}

export interface GuidedPlan {
  preset: GuidedPreset;
  scope: GuidedScope;
  /** Pause multiplier for the repeat stage. */
  multiplier: number;
  stages: GuidedStage[];
}

export const STAGE_INFO: Record<GuidedStageId, { title: string; hint: string; engine: boolean }> = {
  listen: { title: 'Listen', hint: 'Listen to the whole passage without reading. Focus on the overall meaning and melody.', engine: true },
  read: { title: 'Read along', hint: 'Listen again while reading the text. Notice how words are linked, stressed and grouped.', engine: true },
  repeat: { title: 'Repeat', hint: 'Listen to each segment, then repeat it aloud in the pause.', engine: true },
  'shadow-slow': { title: 'Shadow at a comfortable speed', hint: 'Speak along with the voice, a little behind it, at a slower speed.', engine: true },
  shadow: { title: 'Shadow at a more natural speed', hint: 'Speak along with the voice again, closer to its natural speed.', engine: true },
  record: { title: 'Record yourself', hint: 'Read the whole passage aloud on your own, without the model, and record it.', engine: false },
  compare: { title: 'Listen back', hint: 'Listen to the model and to your recording. What sounds different: rhythm, pauses, stress, melody, particular sounds?', engine: false },
  mark: { title: 'Mark for review', hint: 'Mark segments that still feel difficult. They will come back in your review queue.', engine: false },
};

const ORDER: GuidedStageId[] = ['listen', 'read', 'repeat', 'shadow-slow', 'shadow', 'record', 'compare', 'mark'];

function stages(rates: Record<GuidedStageId, number>, reps: number, disabled: GuidedStageId[] = []): GuidedStage[] {
  return ORDER.map((id) => ({ id, enabled: !disabled.includes(id), rate: rates[id], repetitions: id === 'repeat' ? reps : 1 }));
}

export const PRESETS: Record<Exclude<GuidedPreset, 'custom'>, GuidedPlan> = {
  beginner: {
    preset: 'beginner',
    scope: 'paragraph',
    multiplier: 2,
    stages: stages({ listen: 0.8, read: 0.8, repeat: 0.8, 'shadow-slow': 0.7, shadow: 0.85, record: 1, compare: 0.8, mark: 1 }, 2),
  },
  intermediate: {
    preset: 'intermediate',
    scope: 'paragraph',
    multiplier: 1.5,
    stages: stages({ listen: 1, read: 0.9, repeat: 0.9, 'shadow-slow': 0.85, shadow: 1, record: 1, compare: 1, mark: 1 }, 1),
  },
  advanced: {
    preset: 'advanced',
    scope: 'section',
    multiplier: 1.2,
    stages: stages({ listen: 1, read: 1, repeat: 1, 'shadow-slow': 0.9, shadow: 1, record: 1, compare: 1, mark: 1 }, 1),
  },
};

export const DEFAULT_GUIDED: GuidedPlan = PRESETS.intermediate;

/** Practice settings for an engine stage, derived from the learner's own settings. */
export function stageSettings(stage: GuidedStage, plan: GuidedPlan, base: PracticeSettings): PracticeSettings {
  const common = { ...base, rate: clampRate(stage.rate), speakPrompt: base.speakPrompt, autoAdvance: true, record: false };
  switch (stage.id) {
    case 'listen':
      return { ...common, mode: 'listen', hideText: true, gapSeconds: Math.max(0.4, base.gapSeconds) };
    case 'read':
      return { ...common, mode: 'listen', hideText: false, gapSeconds: Math.max(0.4, base.gapSeconds) };
    case 'repeat':
      return { ...common, mode: 'repeat', hideText: false, repetitions: clampReps(stage.repetitions), wait: { ...base.wait, mode: base.wait.mode === 'manual' ? 'manual' : 'proportional', multiplier: plan.multiplier } };
    case 'shadow-slow':
    case 'shadow':
      return { ...common, mode: 'shadow', hideText: false, repetitions: clampReps(stage.repetitions), leadInSeconds: Math.max(1, base.leadInSeconds), shadowGapSeconds: Math.max(0.5, base.shadowGapSeconds), record: base.record };
    default:
      return common;
  }
}

function clampRate(r: number) {
  return Math.min(1.5, Math.max(0.5, Number.isFinite(r) ? r : 1));
}
function clampReps(r: number) {
  return Math.min(10, Math.max(1, Math.round(r) || 1));
}

/** Enabled stages in order. */
export function activeStages(plan: GuidedPlan): GuidedStage[] {
  return plan.stages.filter((s) => s.enabled);
}

/** Move a stage up (−1) or down (+1). Returns a new plan marked as custom. */
export function moveStage(plan: GuidedPlan, id: GuidedStageId, dir: -1 | 1): GuidedPlan {
  const i = plan.stages.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= plan.stages.length) return plan;
  const next = [...plan.stages];
  [next[i], next[j]] = [next[j], next[i]];
  return { ...plan, preset: 'custom', stages: next };
}

export function updateStage(plan: GuidedPlan, id: GuidedStageId, patch: Partial<GuidedStage>): GuidedPlan {
  return { ...plan, preset: 'custom', stages: plan.stages.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
}

/** Repair a stored plan (older or hand-edited settings): every stage present exactly once. */
export function normalisePlan(p: Partial<GuidedPlan> | undefined): GuidedPlan {
  const base = p?.preset && p.preset !== 'custom' ? PRESETS[p.preset] : DEFAULT_GUIDED;
  const seen = new Set<GuidedStageId>();
  const list: GuidedStage[] = [];
  for (const s of p?.stages ?? []) {
    if (!s || !ORDER.includes(s.id) || seen.has(s.id)) continue;
    seen.add(s.id);
    const def = base.stages.find((x) => x.id === s.id)!;
    list.push({ id: s.id, enabled: s.enabled !== false, rate: clampRate(s.rate ?? def.rate), repetitions: clampReps(s.repetitions ?? def.repetitions) });
  }
  for (const s of base.stages) if (!seen.has(s.id)) list.push({ ...s });
  return {
    preset: p?.preset ?? base.preset,
    scope: p?.scope === 'section' ? 'section' : p?.scope === 'paragraph' ? 'paragraph' : base.scope,
    multiplier: Number.isFinite(p?.multiplier) ? Math.min(5, Math.max(0.5, p!.multiplier!)) : base.multiplier,
    stages: list,
  };
}
