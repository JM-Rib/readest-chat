import { describe, test, expect } from 'vitest';
import { shouldAutoIndex } from '@/services/ai/utils/autoIndex';
import type { AISettings } from '@/services/ai/types';

const base = { enabled: true, provider: 'openrouter' } as Partial<AISettings>;

describe('shouldAutoIndex', () => {
  test('indexes automatically when no embedding model is configured', () => {
    expect(shouldAutoIndex({ ...base, openrouterEmbeddingModel: '' } as AISettings)).toBe(true);
  });

  test('keeps the manual button when an embedding model is configured', () => {
    expect(
      shouldAutoIndex({
        ...base,
        openrouterEmbeddingModel: 'text-embedding-3-small',
      } as AISettings),
    ).toBe(false);
  });

  test('checks the embedding model of the active provider only', () => {
    const settings = {
      enabled: true,
      provider: 'ollama',
      ollamaEmbeddingModel: '',
      openrouterEmbeddingModel: 'text-embedding-3-small',
    } as AISettings;
    expect(shouldAutoIndex(settings)).toBe(true);
  });
});
