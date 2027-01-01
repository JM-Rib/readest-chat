import type { AISettings } from '../types';

// Without an embedding model the book is indexed for keyword search only, which
// costs no model calls, so it can start on its own.
export const shouldAutoIndex = (settings: AISettings): boolean => {
  const embeddingModel =
    settings.provider === 'ollama'
      ? settings.ollamaEmbeddingModel
      : settings.provider === 'openrouter'
        ? settings.openrouterEmbeddingModel
        : settings.aiGatewayEmbeddingModel;
  return !embeddingModel;
};
