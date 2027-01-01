import { describe, expect, test } from 'vitest';
import { buildSystemPrompt } from '@/services/ai/prompts';

describe('buildSystemPrompt', () => {
  const prompt = buildSystemPrompt('Dune', 'Frank Herbert', [], 42);

  test('lets the tutor add general knowledge, marked as such', () => {
    expect(prompt).toMatch(/general knowledge/i);
    expect(prompt).toMatch(/not (from|in) the book/i);
  });

  test('still forbids going past the current page', () => {
    expect(prompt).toContain('ONLY discuss content from pages 1 to 42');
  });
});
