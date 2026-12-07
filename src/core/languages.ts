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

/**
 * Languages a translation can be written in. A translation is only read, never
 * spoken, so it needs no voice: this list is longer than LANGUAGES, and every
 * practice language is in it. `lines` suggests "one sentence per line", for
 * scripts that do not mark the end of a sentence.
 */
export interface ReadingLanguage {
  tag: string;
  label: string;
  lines?: boolean;
}

const MORE_READING: ReadingLanguage[] = [
  { tag: 'ar', label: 'Arabic' },
  { tag: 'bn', label: 'Bengali' },
  { tag: 'bg', label: 'Bulgarian' },
  { tag: 'ca', label: 'Catalan' },
  { tag: 'zh-Hans', label: 'Chinese (Simplified)' },
  { tag: 'zh-Hant', label: 'Chinese (Traditional)' },
  { tag: 'hr', label: 'Croatian' },
  { tag: 'cs', label: 'Czech' },
  { tag: 'da', label: 'Danish' },
  { tag: 'nl', label: 'Dutch' },
  { tag: 'et', label: 'Estonian' },
  { tag: 'fi', label: 'Finnish' },
  { tag: 'fr-CA', label: 'French (Canada)' },
  { tag: 'gl', label: 'Galician' },
  { tag: 'el', label: 'Greek' },
  { tag: 'he', label: 'Hebrew' },
  { tag: 'hi', label: 'Hindi' },
  { tag: 'hu', label: 'Hungarian' },
  { tag: 'id', label: 'Indonesian' },
  { tag: 'ga', label: 'Irish' },
  { tag: 'ja', label: 'Japanese' },
  { tag: 'ko', label: 'Korean' },
  { tag: 'lv', label: 'Latvian' },
  { tag: 'lt', label: 'Lithuanian' },
  { tag: 'ms', label: 'Malay' },
  { tag: 'nb', label: 'Norwegian' },
  { tag: 'fa', label: 'Persian' },
  { tag: 'pl', label: 'Polish' },
  { tag: 'ro', label: 'Romanian' },
  { tag: 'ru', label: 'Russian' },
  { tag: 'sr', label: 'Serbian' },
  { tag: 'sk', label: 'Slovak' },
  { tag: 'sl', label: 'Slovenian' },
  { tag: 'sw', label: 'Swahili' },
  { tag: 'sv', label: 'Swedish' },
  { tag: 'tl', label: 'Tagalog' },
  { tag: 'ta', label: 'Tamil' },
  { tag: 'th', label: 'Thai', lines: true },
  { tag: 'tr', label: 'Turkish' },
  { tag: 'uk', label: 'Ukrainian' },
  { tag: 'ur', label: 'Urdu' },
  { tag: 'vi', label: 'Vietnamese' },
  { tag: 'cy', label: 'Welsh' },
];

export const READING_LANGUAGES: ReadingLanguage[] = [
  ...LANGUAGES.map((l) => ({ tag: l.tag, label: l.tag === 'la' ? 'Latin' : l.label })),
  ...MORE_READING,
].sort((a, b) => a.label.localeCompare(b.label, 'en'));

/** Name of a practice or translation language, for labels. */
export function languageLabel(tag: string): string {
  const t = tag.toLowerCase();
  return (
    READING_LANGUAGES.find((l) => l.tag.toLowerCase() === t)?.label ??
    LANGUAGES.find((l) => l.tag.toLowerCase() === t)?.label ??
    READING_LANGUAGES.find((l) => baseLang(l.tag) === baseLang(t))?.label ??
    tag
  );
}

const RTL = new Set(['ar', 'he', 'fa', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ckb']);

/** Writing direction of a language, for the dir attribute. */
export function textDirection(tag: string): 'rtl' | 'ltr' {
  return RTL.has(baseLang(tag)) ? 'rtl' : 'ltr';
}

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
