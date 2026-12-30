import {
  sanitizeTextForSpeech,
  getSpeechLocaleForLanguage,
  getWhisperLanguageForAppLanguage,
  isWhisperNativeAvailable,
  isNativeSpeechRecognitionAvailable,
} from '../engine/voiceEngine';

describe('BuliganAI Offline Voice Engine', () => {
  it('sanitizes markdown and excessive symbols for natural speech playback', () => {
    const raw = '🚨 **TRAPPED IN FLOOD**:\n1. Call **MDRRMO**: 0920-918-2838!';
    const cleaned = sanitizeTextForSpeech(raw);
    expect(cleaned).not.toContain('**');
    expect(cleaned).not.toContain('🚨');
    expect(cleaned).toContain('TRAPPED IN FLOOD');
    expect(cleaned).toContain('0920-918-2838');
  });

  it('maps app languages to BCP-47 speech locales', () => {
    expect(getSpeechLocaleForLanguage('en')).toBe('en-PH');
    expect(getSpeechLocaleForLanguage('tl')).toBe('fil-PH');
    expect(getSpeechLocaleForLanguage('hil')).toBe('fil-PH');
  });

  it('maps app languages to Whisper language codes', () => {
    expect(getWhisperLanguageForAppLanguage('en')).toBe('en');
    expect(getWhisperLanguageForAppLanguage('tl')).toBe('tl');
    expect(getWhisperLanguageForAppLanguage('hil')).toBe('auto');
  });

  it('reports native voice modules safely unavailable in Node/Expo Go without throwing', () => {
    expect(isWhisperNativeAvailable()).toBe(false);
    expect(isNativeSpeechRecognitionAvailable()).toBe(false);
  });
});
