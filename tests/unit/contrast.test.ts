import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Colour contrast of every theme, read from the real stylesheet (WCAG 2.2:
 * 4.5:1 for text, 3:1 for indicators such as focus rings, dots, countdown rings
 * and borders that carry meaning).
 */
const css = readFileSync(join(__dirname, '../../src/styles/app.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block ${selector}`);
  const body = css.slice(start, css.indexOf('}', start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[m[1]] = m[2].toLowerCase();
  return vars;
}

const light = block(':root');
const themes: Record<string, Record<string, string>> = {
  light,
  dark: { ...light, ...block(":root[data-theme='dark']") },
  sepia: { ...light, ...block(":root[data-theme='sepia']") },
};

function luminance(hex: string) {
  const [r, g, b] = hex.slice(1).match(/../g)!.map((x) => {
    const v = parseInt(x, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** [foreground, background, where it is used] */
const TEXT: [string, string, string][] = [
  ['text', 'bg', 'body text'],
  ['text', 'surface', 'text on cards'],
  ['text', 'surface-2', 'text on secondary surfaces'],
  ['text', 'highlight', 'current segment while listening'],
  ['text', 'accent-soft', 'notices'],
  ['text', 'speak-soft', 'warnings'],
  ['text', 'record-soft', 'errors'],
  ['muted', 'bg', 'secondary text'],
  ['muted', 'surface', 'secondary text on cards'],
  ['muted', 'surface-2', 'unselected options of segmented controls'],
  ['accent-strong', 'bg', 'links'],
  ['accent-strong', 'surface', 'selected option of segmented controls'],
  ['accent-strong', 'accent-soft', 'active navigation item, listening label, language badge'],
  ['on-accent', 'accent', 'primary buttons'],
  ['on-accent', 'accent-strong', 'primary buttons (hover)'],
  ['speak-strong', 'speak-soft', '“Your turn” label'],
  ['speak-strong', 'bg', 'speaking text on the page'],
  ['ref', 'ref-soft', 'translation under the current segment; translation toggle'],
  ['ref', 'bg', 'translation in the reader'],
  ['ref', 'surface', 'translation in the alignment editor'],
  ['record-strong', 'record-soft', '“Recording” label'],
  ['danger', 'surface', 'delete buttons'],
  ['danger', 'bg', 'delete buttons on the page'],
];

const INDICATORS: [string, string, string][] = [
  ['accent', 'bg', 'focus ring, progress bars, listening dot'],
  ['accent', 'surface', 'focus ring on cards'],
  ['speak', 'bg', 'countdown ring while it is your turn'],
  ['speak', 'surface-2', 'countdown ring against its track'],
  ['record', 'bg', 'recording dot'],
  ['record', 'record-soft', 'recording dot inside its label'],
  ['ref', 'surface', 'translation field border'],
];

describe.each(Object.keys(themes))('%s theme', (name) => {
  const t = themes[name];
  it('defines every colour role', () => {
    for (const [a, b] of [...TEXT, ...INDICATORS]) {
      expect(t[a], `--${a}`).toMatch(/^#/);
      expect(t[b], `--${b}`).toMatch(/^#/);
    }
  });
  it.each(TEXT)('text --%s on --%s (%s) is at least 4.5:1', (fg, bg) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(INDICATORS)('indicator --%s on --%s (%s) is at least 3:1', (fg, bg) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(3);
  });
});

describe('state colours stay distinguishable', () => {
  it.each(Object.keys(themes))('%s: listening, speaking, translation and recording use different hues', (name) => {
    const t = themes[name];
    const marks = ['accent', 'speak', 'ref', 'record'].map((k) => t[k]);
    expect(new Set(marks).size).toBe(4);
  });
});
