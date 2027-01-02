'use client';

import { useEffect, useRef } from 'react';
import { useEnv } from '@/context/EnvContext';
import { useSettingsStore } from '@/store/settingsStore';
import { stopAnswerSpeech, toggleAnswerSpeech } from '@/services/ai/answerSpeech';

// latestKey is `${id}\u0000${text}` for the newest answer, '' for none. A string
// keeps the chat's store selectors from returning a new object on every update.
// Reads a new answer aloud when a turn finishes; a new turn stops speech.
export const useAutoReadAnswers = (isRunning: boolean, latestKey: string) => {
  const { appService } = useEnv();
  const enabled = useSettingsStore((s) => !!s.settings?.aiSettings?.autoReadAnswers);
  const latestRef = useRef(latestKey);
  const wasRunning = useRef(false);

  useEffect(() => {
    latestRef.current = latestKey;
  });

  useEffect(() => {
    if (isRunning) {
      wasRunning.current = true;
      stopAnswerSpeech();
      return;
    }
    if (!wasRunning.current) return;
    wasRunning.current = false;
    const key = latestRef.current;
    const split = key.indexOf('\u0000');
    if (enabled && split > 0) {
      toggleAnswerSpeech(key.slice(0, split), key.slice(split + 1), {
        isMobile: !!appService?.isMobile,
        auto: true,
      });
    }
  }, [isRunning, enabled, appService]);

  useEffect(() => () => stopAnswerSpeech(), []);
};
