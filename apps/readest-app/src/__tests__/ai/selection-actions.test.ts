import { describe, test, expect } from 'vitest';
import { classifyTutorError } from '@/services/ai/utils/tutorError';
import { buildSelectionPrompt } from '@/services/ai/utils/selectionPrompt';

describe('classifyTutorError', () => {
  test('treats a failed request with no response as offline', () => {
    expect(classifyTutorError(new TypeError('Failed to fetch'))).toBe('offline');
    expect(classifyTutorError(new TypeError('Load failed'))).toBe('offline');
    expect(classifyTutorError(new Error('error sending request for url'))).toBe('offline');
  });

  test('maps provider status codes to a reason the reader can act on', () => {
    expect(classifyTutorError({ statusCode: 401, message: 'x' })).toBe('auth');
    expect(classifyTutorError({ statusCode: 403, message: 'x' })).toBe('auth');
    expect(classifyTutorError({ statusCode: 429, message: 'x' })).toBe('quota');
    expect(classifyTutorError({ statusCode: 402, message: 'x' })).toBe('quota');
  });

  test('anything else is a generic error', () => {
    expect(classifyTutorError({ statusCode: 500, message: 'boom' })).toBe('other');
    expect(classifyTutorError(new Error('boom'))).toBe('other');
  });
});

describe('buildSelectionPrompt', () => {
  test('quotes the passage under its intro, line by line', () => {
    expect(buildSelectionPrompt('First line\nsecond', 'Explain this passage')).toBe(
      'Explain this passage:\n\n> First line\n> second',
    );
  });
});
