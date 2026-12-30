import { sanitizeFtsQuery, buildInjectedRAGContext } from '../memory/ftsRetriever';
import {
  formatPromptForModel,
  getStopTokensForArchitecture,
  HINIGARAN_SYSTEM_PROMPT,
} from '../engine/promptTemplates';
import { estimateTokenCount, truncateContextWindow } from '../engine/tokenCounter';
import { validateModelFilename, estimateModelRamRequirementsMb } from '../core/modelIntegrity';
import { formatBytes, isLowRamDevice } from '../core/deviceStats';

describe('BuliganAI Core & Engine Unit Tests', () => {
  describe('FTS Query Sanitizer', () => {
    it('removes harmful special characters and joins keywords with OR', () => {
      const sanitized = sanitizeFtsQuery('evacuation "center" & tagda* (high)');
      expect(sanitized).toBe('evacuation OR center OR tagda OR high');
    });

    it('returns empty string for punctuation-only queries', () => {
      const sanitized = sanitizeFtsQuery('***??---');
      expect(sanitized).toBe('');
    });
  });

  describe('RAG Context Ingestion', () => {
    it('formats emergency chunks with clear category markers', () => {
      const chunks = [
        {
          title: 'Tagda Evacuation Center',
          category: 'evacuation_center',
          barangay: 'Tagda',
          content: 'Tagda Elementary School Covered Court with generator.',
          rank: -1.5,
        },
      ];
      const context = buildInjectedRAGContext(chunks);
      expect(context).toContain('=== HINIGARAN EMERGENCY REFERENCE DATA');
      expect(context).toContain('EVACUATION_CENTER - Tagda');
      expect(context).toContain('Tagda Elementary School Covered Court');
    });
  });

  describe('Prompt Templates & Stop Tokens', () => {
    it('formats Gemma turn structure properly', () => {
      const prompt = formatPromptForModel(
        [
          { role: 'user', content: 'Diin ang evacuation center sa Tagda?' },
        ],
        'gemma'
      );
      expect(prompt).toContain('<start_of_turn>user\nDiin ang evacuation center sa Tagda?<end_of_turn>');
      expect(prompt).toContain('<start_of_turn>model\n');
    });

    it('provides correct Gemma stop tokens', () => {
      const stopTokens = getStopTokensForArchitecture('gemma');
      expect(stopTokens).toContain('<end_of_turn>');
      expect(stopTokens).toContain('<start_of_turn>');
    });
  });

  describe('Context Window Sliding', () => {
    it('retains system message and truncates oldest turns when budget exceeded', () => {
      const messages = [
        { role: 'system' as const, content: HINIGARAN_SYSTEM_PROMPT },
        { role: 'user' as const, content: 'Old user turn 1' },
        { role: 'assistant' as const, content: 'Old assistant turn 1' },
        { role: 'user' as const, content: 'Recent question' },
      ];

      const truncated = truncateContextWindow(messages, 200, 50);
      expect(truncated[0].role).toBe('system');
      expect(truncated[truncated.length - 1].content).toBe('Recent question');
    });
  });

  describe('Model Integrity & RAM Estimations', () => {
    it('validates .gguf filenames', () => {
      expect(validateModelFilename('gemma-3n-e2b.gguf')).toBe(true);
      expect(validateModelFilename('gemma-3n-e2b.bin')).toBe(false);
    });

    it('estimates RAM usage correctly for a 1.5GB model', () => {
      const sizeBytes = 1.5 * 1024 * 1024 * 1024;
      const ramMb = estimateModelRamRequirementsMb(sizeBytes);
      expect(ramMb).toBeGreaterThan(1500);
      expect(ramMb).toBeLessThan(2200);
    });

    it('flags low RAM devices accurately', () => {
      expect(isLowRamDevice(3000)).toBe(true);
      expect(isLowRamDevice(6000)).toBe(false);
    });
  });
});
