/**
 * Languages and regional accents offered by Imitatio. A language is usable
 * when the device (or a future engine) provides a voice for it; the UI tells
 * the user when no voice is installed instead of silently using another one.
 */
export interface LanguageOption {
  tag: string; // BCP-47
  label: string;
  /** Voice language prefixes that may be used for this option, best first. */
  voiceLangs: string[];
  /** Shown next to the option when the voice is only an approximation. */
  note?: string;
}

export const LANGUAGES: LanguageOption[] = [
  { tag: 'en-US', label: 'English (American)', voiceLangs: ['en-US'] },
  { tag: 'en-GB', label: 'English (British)', voiceLangs: ['en-GB'] },
  { tag: 'fr-FR', label: 'French (France)', voiceLangs: ['fr-FR', 'fr'] },
  { tag: 'it-IT', label: 'Italian', voiceLangs: ['it-IT', 'it'] },
  { tag: 'es-ES', label: 'Spanish (Spain)', voiceLangs: ['es-ES'] },
  { tag: 'es-MX', label: 'Spanish (Latin America)', voiceLangs: ['es-MX', 'es-US', 'es-419'] },
  { tag: 'pt-BR', label: 'Portuguese (Brazil)', voiceLangs: ['pt-BR'] },
  { tag: 'pt-PT', label: 'Portuguese (Portugal)', voiceLangs: ['pt-PT'] },
  { tag: 'de-DE', label: 'German', voiceLangs: ['de-DE', 'de'] },
  {
    tag: 'la',
    label: 'Latin (Italian voice, Ecclesiastical-style)',
    voiceLangs: ['la', 'it-IT', 'it'],
    note: 'Devices rarely include a Latin voice, so an Italian voice reads Latin. This only approximates the Ecclesiastical (Italianate) pronunciation; it is not the Classical (restored) pronunciation taught in most Latin courses, and vowel length and word stress may be wrong. For Classical pronunciation, import a recording by a teacher as audio.',
  },
];

export function findLanguage(tag: string): LanguageOption {
  return (
    LANGUAGES.find((l) => l.tag.toLowerCase() === tag.toLowerCase()) ??
    LANGUAGES.find((l) => l.tag.split('-')[0] === tag.split('-')[0].toLowerCase()) ?? {
      tag,
      label: tag,
      voiceLangs: [tag],
    }
  );
}

/** Base language code ("pt" for "pt-BR"). */
export function baseLang(tag: string): string {
  return tag.split(/[-_]/)[0].toLowerCase();
}

const STOPWORDS: Record<string, string[]> = {
  en: ['the', 'and', 'of', 'to', 'is', 'that', 'it', 'with', 'for', 'was', 'this', 'you'],
  fr: ['le', 'la', 'les', 'et', 'des', 'est', 'une', 'que', 'pour', 'dans', 'pas', 'nous'],
  it: ['il', 'che', 'di', 'è', 'per', 'una', 'sono', 'non', 'della', 'gli', 'anche', 'questo'],
  es: ['el', 'los', 'que', 'y', 'del', 'las', 'por', 'una', 'para', 'es', 'con', 'pero'],
  pt: ['o', 'os', 'que', 'e', 'do', 'da', 'não', 'uma', 'para', 'com', 'é', 'você'],
  de: ['der', 'die', 'und', 'das', 'ist', 'nicht', 'ich', 'mit', 'ein', 'eine', 'auch', 'sie'],
  la: ['et', 'est', 'in', 'non', 'ad', 'cum', 'quod', 'sed', 'qui', 'quae', 'ut', 'enim'],
};

/**
 * Very small stop-word language guess. It is only a default for the
 * language picker; the user always confirms the language.
 */
export function guessLanguage(text: string): string | null {
  const words = text.toLowerCase().match(/\p{L}+/gu)?.slice(0, 3000) ?? [];
  if (words.length < 5) return null;
  const counts: Record<string, number> = {};
  for (const [lang, list] of Object.entries(STOPWORDS)) {
    const set = new Set(list);
    counts[lang] = words.reduce((n, w) => n + (set.has(w) ? 1 : 0), 0);
  }
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] === 0) return null;
  return ranked[0][0];
}
