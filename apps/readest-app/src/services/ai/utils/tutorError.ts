export type TutorErrorKind = 'offline' | 'auth' | 'quota' | 'other';

const OFFLINE_PATTERN = /failed to fetch|load failed|network|error sending request|connection/i;

export const classifyTutorError = (error: unknown): TutorErrorKind => {
  const statusCode = (error as { statusCode?: number } | null)?.statusCode;
  if (statusCode === 401 || statusCode === 403) return 'auth';
  if (statusCode === 402 || statusCode === 429) return 'quota';
  if (statusCode !== undefined) return 'other';
  const message = error instanceof Error ? error.message : '';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  return OFFLINE_PATTERN.test(message) ? 'offline' : 'other';
};
