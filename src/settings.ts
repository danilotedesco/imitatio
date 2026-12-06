import { useSyncExternalStore } from 'react';
import type { PracticeSettings } from './core/types';
import { DEFAULT_GUIDED, normalisePlan, type GuidedPlan } from './core/guided';

export type Theme = 'system' | 'light' | 'dark' | 'sepia';

export interface AppSettings {
  theme: Theme;
  /** Reading text size multiplier. */
  fontScale: number;
  lineHeight: number;
  defaultLang: string;
  /** Chosen voiceURI per language tag. */
  voices: Record<string, string>;
  practice: PracticeSettings;
  dailyGoalMin: number;
  /** Last opened document, for "Continue". */
  lastDocId: string | null;
  /** Guided routine configuration. */
  guided: GuidedPlan;
  /** Offer a short optional reflection when a session ends. Off by default. */
  askReflection: boolean;
  /** Pause Repeat/Shadow practice automatically when the app goes to the background. */
  autoPauseHidden: boolean;
  /** The short introduction on Home was dismissed. */
  introSeen: boolean;
}

export const DEFAULT_PRACTICE: PracticeSettings = {
  mode: 'repeat',
  level: 'sentence',
  rate: 1,
  repetitions: 1,
  wait: { mode: 'proportional', fixedSeconds: 3, multiplier: 1.5, prepSeconds: 0.5, minSeconds: 1.5, maxSeconds: 20 },
  gapSeconds: 0.6,
  shadowGapSeconds: 1,
  leadInSeconds: 0,
  autoAdvance: true,
  cues: true,
  record: false,
  speakPrompt: true,
  hideText: false,
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  fontScale: 1,
  lineHeight: 1.6,
  defaultLang: 'en-US',
  voices: {},
  practice: DEFAULT_PRACTICE,
  dailyGoalMin: 15,
  lastDocId: null,
  guided: DEFAULT_GUIDED,
  askReflection: false,
  autoPauseHidden: true,
  introSeen: false,
};

const KEY = 'imitatio.settings.v1';
const listeners = new Set<() => void>();
let current: AppSettings = load();

function load(): AppSettings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      practice: { ...DEFAULT_PRACTICE, ...parsed.practice, wait: { ...DEFAULT_PRACTICE.wait, ...parsed.practice?.wait } },
      voices: { ...parsed.voices },
      guided: normalisePlan(parsed.guided),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function getSettings() {
  return current;
}

export function updateSettings(patch: Partial<AppSettings> | ((s: AppSettings) => Partial<AppSettings>)) {
  const p = typeof patch === 'function' ? patch(current) : patch;
  current = { ...current, ...p };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* private mode / quota: keep in memory */
  }
  listeners.forEach((l) => l());
}

export function updatePractice(patch: Partial<PracticeSettings>) {
  updateSettings((s) => ({ practice: { ...s.practice, ...patch, wait: { ...s.practice.wait, ...patch.wait } } }));
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => current,
  );
}

export function resetSettings() {
  updateSettings(DEFAULT_SETTINGS);
}
