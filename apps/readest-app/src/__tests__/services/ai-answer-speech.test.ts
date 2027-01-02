import { beforeEach, describe, expect, it, vi } from 'vitest';

const playVoicePreview = vi.hoisted(() => vi.fn());
const synthesizeVoicePreview = vi.hoisted(() => vi.fn());
const playSynthesizedPreview = vi.hoisted(() => vi.fn());
const isReadingPlaying = vi.hoisted(() => vi.fn(() => false));
vi.mock('@/services/tts/voicePreview', () => ({
  playVoicePreview,
  synthesizeVoicePreview,
  playSynthesizedPreview,
  isReadingPlaying,
  primeVoicePreview: vi.fn(),
  suspendReadingForPreview: vi.fn(async () => false),
}));

import { pickEdgeVoiceId } from '@/services/tts/wordPronouncer';
import {
  answerToSpeechText,
  speechChunks,
  stopAnswerSpeech,
  toggleAnswerSpeech,
  useAnswerSpeechStore,
} from '@/services/ai/answerSpeech';

const ANSWER =
  'Here is **the point** and a [link](https://x.y).\n\n```ts\nconst x = 1;\n```\n\n- first item';
const LONG_ANSWER = 'This is a sentence of moderate length. '.repeat(20);

// Plays until its signal aborts, like the real engines do.
const playUntilStopped = (_data: unknown, _rate: unknown, signal: AbortSignal) =>
  new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve()));

beforeEach(() => {
  localStorage.clear();
  stopAnswerSpeech();
  playVoicePreview.mockReset();
  synthesizeVoicePreview.mockReset();
  synthesizeVoicePreview.mockImplementation(async () => new ArrayBuffer(8));
  playSynthesizedPreview.mockReset();
  playSynthesizedPreview.mockImplementation(playUntilStopped);
  isReadingPlaying.mockReturnValue(false);
});

describe('answerToSpeechText', () => {
  it('drops code blocks and markup, keeps the words of links and lists', () => {
    const text = answerToSpeechText(ANSWER);

    expect(text).toContain('Here is the point and a link.');
    expect(text).toContain('first item');
    expect(text).not.toContain('const x');
    expect(text).not.toMatch(/[*`[\]]|https?:/);
  });
});

describe('speechChunks', () => {
  it('keeps short answers in one chunk and splits long ones at sentence ends', () => {
    expect(speechChunks('One. Two.')).toEqual(['One. Two.']);

    const chunks = speechChunks(LONG_ANSWER.trim());

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 300)).toBe(true);
    expect(chunks.every((c) => c.endsWith('.'))).toBe(true);
    expect(chunks.join(' ')).toBe(LONG_ANSWER.trim());
  });
});

describe('toggleAnswerSpeech', () => {
  it('speaks with the Edge voice for the language, at normal speed', async () => {
    await toggleAnswerSpeech('a1', ANSWER, { isMobile: false });

    await vi.waitFor(() => expect(playSynthesizedPreview).toHaveBeenCalled());
    expect(synthesizeVoicePreview).toHaveBeenCalledWith(
      expect.objectContaining({ engine: 'edge-tts', voiceId: pickEdgeVoiceId('en') }),
      expect.any(AbortSignal),
    );
    expect(playSynthesizedPreview.mock.calls[0]![1]).toBe(1);
    expect(useAnswerSpeechStore.getState().activeId).toBe('a1');
  });

  it('fetches the next sentence while the current one plays', async () => {
    await toggleAnswerSpeech('a1', LONG_ANSWER, { isMobile: false });

    await vi.waitFor(() => expect(synthesizeVoicePreview).toHaveBeenCalledTimes(2));
    expect(playSynthesizedPreview).toHaveBeenCalledTimes(1);
  });

  it('auto-read stays silent while Read Aloud is playing', async () => {
    isReadingPlaying.mockReturnValue(true);

    await toggleAnswerSpeech('a1', ANSWER, { isMobile: false, auto: true });

    expect(synthesizeVoicePreview).not.toHaveBeenCalled();
    expect(useAnswerSpeechStore.getState().activeId).toBeNull();
  });

  it('stops the answer that is playing when its button is tapped again', async () => {
    await toggleAnswerSpeech('a1', ANSWER, { isMobile: false });
    await vi.waitFor(() => expect(playSynthesizedPreview).toHaveBeenCalled());
    const signal = playSynthesizedPreview.mock.calls[0]![2] as AbortSignal;

    await toggleAnswerSpeech('a1', ANSWER, { isMobile: false });

    expect(signal.aborted).toBe(true);
    expect(useAnswerSpeechStore.getState().activeId).toBeNull();
  });

  it('replaces the answer that is playing with another', async () => {
    await toggleAnswerSpeech('a1', ANSWER, { isMobile: false });
    await vi.waitFor(() => expect(playSynthesizedPreview).toHaveBeenCalled());
    const first = playSynthesizedPreview.mock.calls[0]![2] as AbortSignal;

    await toggleAnswerSpeech('a2', ANSWER, { isMobile: false });

    expect(first.aborted).toBe(true);
    expect(useAnswerSpeechStore.getState().activeId).toBe('a2');
  });

  it('does nothing for an answer with no speakable text', async () => {
    await toggleAnswerSpeech('a1', '```\nonly code\n```', { isMobile: false });

    expect(synthesizeVoicePreview).not.toHaveBeenCalled();
    expect(useAnswerSpeechStore.getState().activeId).toBeNull();
  });
});
