'use client';

import { SquareIcon, Volume2Icon } from 'lucide-react';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { toggleAnswerSpeech, useAnswerSpeechStore } from '@/services/ai/answerSpeech';

export const AnswerSpeechButton = ({ id, text }: { id: string; text: string }) => {
  const _ = useTranslation();
  const { appService } = useEnv();
  const speaking = useAnswerSpeechStore((s) => s.activeId === id);
  const label = speaking ? _('Stop reading') : _('Read aloud');

  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      onClick={() => toggleAnswerSpeech(id, text, { isMobile: !!appService?.isMobile })}
      className='text-base-content/40 hover:bg-base-200 hover:text-base-content flex size-6 items-center justify-center rounded-full transition-colors'
    >
      {speaking ? (
        <SquareIcon className='size-3' fill='currentColor' />
      ) : (
        <Volume2Icon className='size-3' />
      )}
    </button>
  );
};
