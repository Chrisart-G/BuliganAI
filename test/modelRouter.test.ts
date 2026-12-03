import {
  CURATED_MODELS,
  RECOMMENDED_BUNDLE_IDS,
  rankActivatedModelsForQuery,
} from '../core/modelManager';
import { getLanguageDirective } from '../engine/promptTemplates';

describe('BuliganAI Smart Model Router & Hiligaynon Prompting', () => {
  it('ranks Sailor2 1B first for Hiligaynon queries when multiple models are activated', () => {
    const ranked = rankActivatedModelsForQuery(
      ['gemma-3-1b-q4', 'sailor2-1b-q4', 'qwen2.5-1.5b-q4'],
      'hil',
      'Ano ang himuon kon may baha?'
    );
    expect(ranked.map((m) => m.id)).toEqual([
      'sailor2-1b-q4',
      'qwen2.5-1.5b-q4',
      'gemma-3-1b-q4',
    ]);
  });

  it('ranks Gemma 3 1B first for English queries when Sailor2 and Gemma 3 are activated', () => {
    const ranked = rankActivatedModelsForQuery(
      ['sailor2-1b-q4', 'gemma-3-1b-q4'],
      'en',
      'Where is the nearest evacuation center?'
    );
    expect(ranked[0].id).toBe('gemma-3-1b-q4');
  });

  it('detects Hiligaynon keywords even when app language is English', () => {
    const ranked = rankActivatedModelsForQuery(
      ['gemma-3-1b-q4', 'sailor2-1b-q4'],
      'en',
      'Diin pwede magbakwit kon may baha?'
    );
    expect(ranked[0].id).toBe('sailor2-1b-q4');
  });

  it('has valid recommended bundle model IDs in CURATED_MODELS', () => {
    for (const id of RECOMMENDED_BUNDLE_IDS) {
      expect(CURATED_MODELS.some((m) => m.id === id)).toBe(true);
    }
  });

  it('includes Hiligaynon vocabulary guide and few-shot example in hil directive', () => {
    const directive = getLanguageDirective('hil');
    expect(directive).toContain('HILIGAYNON VOCABULARY GUIDE');
    expect(directive).toContain('magbakwit');
    expect(directive).toContain('0920-918-2838');
  });
});
