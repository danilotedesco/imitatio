import { describe, expect, it } from 'vitest';
import { resolveVoice, voiceMatch, voicesFor } from '../../src/audio/webSpeech';

const v = (name: string, lang: string, localService = true) => ({ name, lang, voiceURI: name, localService, default: false }) as SpeechSynthesisVoice;
const voices = [v('Daniel', 'en-GB'), v('Samantha', 'en-US'), v('Alice', 'it-IT'), v('Google español', 'es-ES', false), v('Paulina', 'es-MX'), v('Luciana', 'pt_BR'), v('Anna', 'de-DE')];

describe('voice selection', () => {
  it('classifies voices as exact, other accent, approximation, or unrelated', () => {
    expect(voiceMatch('en-GB', v('x', 'en-GB'))).toBe('exact');
    expect(voiceMatch('en-GB', v('x', 'en-US'))).toBe('accent');
    expect(voiceMatch('la', v('x', 'it-IT'))).toBe('approx');
    expect(voiceMatch('fr-FR', v('x', 'it-IT'))).toBeNull();
    expect(voiceMatch('es-MX', v('x', 'es-US'))).toBe('exact');
    expect(voiceMatch('pt-BR', v('x', 'pt_BR'))).toBe('exact');
  });

  it('ranks exact regional voices before other accents', () => {
    expect(voicesFor('en-GB', voices).map((x) => x.name)).toEqual(['Daniel', 'Samantha']);
    expect(voicesFor('es-MX', voices).map((x) => x.name)).toEqual(['Paulina', 'Google español']);
  });

  it('never substitutes an unrelated language', () => {
    expect(voicesFor('fr-FR', voices)).toEqual([]);
    expect(resolveVoice('fr-FR', undefined, voices)).toBeUndefined();
  });

  it('Latin uses Italian voices only as a labelled approximation', () => {
    expect(voicesFor('la', voices).map((x) => x.name)).toEqual(['Alice']);
  });

  it('keeps the learner’s chosen voice when installed, otherwise the best match', () => {
    expect(resolveVoice('en-GB', 'Samantha', voices)?.name).toBe('Samantha');
    expect(resolveVoice('en-GB', 'Uninstalled voice', voices)?.name).toBe('Daniel');
  });
});
