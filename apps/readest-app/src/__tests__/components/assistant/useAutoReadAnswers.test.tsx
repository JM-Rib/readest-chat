import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const playVoicePreview = vi.hoisted(() => vi.fn());
const synthesizeVoicePreview = vi.hoisted(() => vi.fn());
const playSynthesizedPreview = vi.hoisted(() => vi.fn());
vi.mock('@/services/tts/voicePreview', () => ({
  playVoicePreview,
  synthesizeVoicePreview,
  playSynthesizedPreview,
  isReadingPlaying: () => false,
  primeVoicePreview: vi.fn(),
  suspendReadingForPreview: vi.fn(async () => false),
}));
vi.mock('@/context/EnvContext', () => ({ useEnv: () => ({ appService: { isMobile: false } }) }));

import { useSettingsStore } from '@/store/settingsStore';
import { stopAnswerSpeech } from '@/services/ai/answerSpeech';
import { useAutoReadAnswers } from '@/components/assistant/useAutoReadAnswers';

const KEY = 'a1\u0000The answer is forty-two.';

const playUntilStopped = (_data: unknown, _rate: unknown, signal: AbortSignal) =>
  new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve()));

const setAutoRead = (autoReadAnswers: boolean) =>
  useSettingsStore.setState({
    settings: { aiSettings: { autoReadAnswers } },
  } as unknown as ReturnType<typeof useSettingsStore.getState>);

beforeEach(() => {
  localStorage.clear();
  stopAnswerSpeech();
  synthesizeVoicePreview.mockReset();
  synthesizeVoicePreview.mockImplementation(async () => new ArrayBuffer(8));
  playSynthesizedPreview.mockReset();
  playSynthesizedPreview.mockImplementation(playUntilStopped);
});

describe('useAutoReadAnswers', () => {
  it('reads the newest answer aloud when a turn finishes', async () => {
    setAutoRead(true);
    const { rerender } = renderHook(({ running }) => useAutoReadAnswers(running, KEY), {
      initialProps: { running: true },
    });
    expect(synthesizeVoicePreview).not.toHaveBeenCalled();

    rerender({ running: false });

    await vi.waitFor(() => expect(playSynthesizedPreview).toHaveBeenCalled());
    expect(synthesizeVoicePreview).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'The answer is forty-two.' }),
      expect.any(AbortSignal),
    );
  });

  it('stays silent when the setting is off', () => {
    setAutoRead(false);
    const { rerender } = renderHook(({ running }) => useAutoReadAnswers(running, KEY), {
      initialProps: { running: true },
    });

    rerender({ running: false });

    expect(synthesizeVoicePreview).not.toHaveBeenCalled();
  });

  it('stops the answer that is playing when a new turn starts', async () => {
    setAutoRead(true);
    const { rerender } = renderHook(({ running }) => useAutoReadAnswers(running, KEY), {
      initialProps: { running: true },
    });
    rerender({ running: false });
    await vi.waitFor(() => expect(playSynthesizedPreview).toHaveBeenCalled());
    const signal = playSynthesizedPreview.mock.calls[0]![2] as AbortSignal;

    rerender({ running: true });

    expect(signal.aborted).toBe(true);
  });
});
