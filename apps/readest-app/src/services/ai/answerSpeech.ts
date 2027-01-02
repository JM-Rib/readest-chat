import { create } from 'zustand';
import { EdgeSpeechTTS } from '@/libs/edgeTTS';
import {
  isReadingPlaying,
  playSynthesizedPreview,
  playVoicePreview,
  primeVoicePreview,
  suspendReadingForPreview,
  synthesizeVoicePreview,
} from '@/services/tts/voicePreview';
import { pickEdgeVoiceId } from '@/services/tts/wordPronouncer';
import { detectLanguage, isSameLang } from '@/utils/lang';
import { eventDispatcher } from '@/utils/event';
import { stubTranslation as _ } from '@/utils/misc';

// Speaks AI answers with an Edge neural voice for the answer's language (the
// system voice where Edge has none), at normal speed. Only one answer plays at
// a time.

interface AnswerSpeechState {
  activeId: string | null;
  loading: boolean;
}

export const useAnswerSpeechStore = create<AnswerSpeechState>(() => ({
  activeId: null,
  loading: false,
}));

let controller: AbortController | null = null;

export const answerText = (parts: readonly { type: string; text?: unknown }[]): string =>
  parts
    .flatMap((part) => (part.type === 'text' && typeof part.text === 'string' ? [part.text] : []))
    .join('\n\n');

export const answerToSpeechText = (markdown: string): string =>
  markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const speechChunks = (text: string, maxChars = 300): string[] => {
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]*|[.!?。！？]+/g) ?? [text];
  const chunks: string[] = [];
  for (const sentence of sentences) {
    const last = chunks.length - 1;
    if (last >= 0 && chunks[last]!.length + sentence.length <= maxChars) {
      chunks[last] = `${chunks[last]} ${sentence.trim()}`;
    } else {
      chunks.push(sentence.trim());
    }
  }
  return chunks.filter(Boolean);
};

// Answers are read at normal speed, whatever Read Aloud's rate is.
const ANSWER_RATE = 1;

const answerVoice = (lang: string, isMobile: boolean) =>
  EdgeSpeechTTS.voices.some((v) => isSameLang(v.lang, lang))
    ? { engine: 'edge-tts', voiceId: pickEdgeVoiceId(lang) }
    : { engine: isMobile ? 'native-tts' : 'web-speech', voiceId: '' };

export const stopAnswerSpeech = () => {
  controller?.abort();
  controller = null;
  useAnswerSpeechStore.setState({ activeId: null, loading: false });
};

// `auto`: read because a reply just finished. It stays silent while Read
// Aloud plays, and does not pause Read Aloud.
export const toggleAnswerSpeech = (
  id: string,
  markdown: string,
  { isMobile, auto = false }: { isMobile: boolean; auto?: boolean },
): void => {
  const wasActive = useAnswerSpeechStore.getState().activeId === id;
  if (auto && isReadingPlaying()) return;
  stopAnswerSpeech();
  if (wasActive) return;

  const text = answerToSpeechText(markdown);
  if (!text) return;

  const lang = detectLanguage(text);
  const { engine, voiceId } = answerVoice(lang, isMobile);
  const chunks = speechChunks(text);

  const current = new AbortController();
  controller = current;
  useAnswerSpeechStore.setState({ activeId: id, loading: true });
  // Unlocks the audio element while this click still counts as a user gesture.
  if (!auto) primeVoicePreview();
  const speak = async () => {
    if (!auto && isReadingPlaying()) await suspendReadingForPreview();
    const onStart = () => {
      if (!current.signal.aborted) useAnswerSpeechStore.setState({ loading: false });
    };
    if (engine !== 'edge-tts') {
      for (const chunk of chunks) {
        if (current.signal.aborted) return;
        await playVoicePreview({ engine, voiceId, lang, text: chunk }, current.signal, {
          rate: ANSWER_RATE,
          onStart,
        });
      }
      return;
    }
    // Each sentence is fetched while the previous one plays, so the gaps stay short.
    const synth = (text: string) =>
      synthesizeVoicePreview({ engine, voiceId, lang, text }, current.signal);
    let pending = synth(chunks[0]!);
    for (let index = 0; index < chunks.length; index++) {
      const data = await pending;
      if (current.signal.aborted) return;
      if (index + 1 < chunks.length) {
        pending = synth(chunks[index + 1]!);
        pending.catch(() => {});
      }
      await playSynthesizedPreview(data, ANSWER_RATE, current.signal, onStart);
    }
  };
  speak()
    .catch(() => {
      if (current.signal.aborted) return;
      eventDispatcher.dispatch('toast', {
        type: 'error',
        message: _("Couldn't read this answer aloud"),
      });
    })
    .finally(() => {
      if (controller === current) stopAnswerSpeech();
    });
};
