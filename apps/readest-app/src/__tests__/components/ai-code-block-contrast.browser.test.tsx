/**
 * A fenced code block in an AI answer must stay readable: its text has to
 * contrast with the background it paints on, in every theme and on e-ink.
 * Both chats are covered: the default chat's Thread wrapper forces code text
 * to the theme colour, and the agent chat paints a translucent tint.
 *
 * Contrast is measured on resolved colours. A canvas flattens the translucent
 * backgrounds over the theme's page colour, so the assertion sees what the
 * user sees rather than the class names.
 */

import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { page } from 'vitest/browser';
import {
  AssistantRuntimeProvider,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react';
import { MarkdownText } from '@/components/assistant/MarkdownText';
import { AssistantTextPart } from '@/services/reedy/ui/parts/TextPart';

await import('@/styles/globals.css');

const ANSWER = '```ts\nconst answer = 42;\n```\n\n```\nplain block\n```';

const ctx = document.createElement('canvas').getContext('2d')!;
const paint = (layers: string[], base: string): number[] => {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1, 1);
  for (const color of layers) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  }
  return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
};

const luminance = ([r, g, b]: number[]) => {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(b!);
};

const contrastOf = (a: number[], b: number[]) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};

const codeContrast = (code: HTMLElement) => {
  const layers: string[] = [];
  for (let node: HTMLElement | null = code; node; node = node.parentElement) {
    layers.unshift(getComputedStyle(node).backgroundColor);
  }
  const pageColor = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-base-100')
    .trim();
  const text = paint([getComputedStyle(code).color], 'rgb(0, 0, 0)');
  return contrastOf(text, paint(layers, pageColor));
};

const DefaultChatAnswer = ({ text }: { text: string }) => {
  const runtime = useLocalRuntime(
    { run: async () => ({ content: [] }) },
    { initialMessages: [{ role: 'assistant', content: text }] },
  );
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Messages
        components={{
          Message: () => (
            // Same wrapper as AssistantMessage in components/assistant/Thread.tsx.
            <div className='prose prose-xs text-base-content [&_*]:text-base-content! [&_a]:text-primary! [&_code]:text-base-content! select-text text-sm'>
              <MessagePrimitive.Parts components={{ Text: MarkdownText }} />
            </div>
          ),
        }}
      />
    </AssistantRuntimeProvider>
  );
};

const chats: [string, (text: string) => React.ReactElement][] = [
  ['the default chat', (text) => <DefaultChatAnswer text={text} />],
  ['the agent chat', (text) => <AssistantTextPart text={text} />],
];

const themes: [string, string, boolean][] = [
  ['light', 'default-light', false],
  ['dark', 'default-dark', false],
  ['e-ink', 'default-light', true],
];

beforeAll(async () => {
  await page.viewport(800, 600);
});
afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-eink');
  document.documentElement.removeAttribute('data-theme');
});

describe.each(chats)('code blocks in %s', (_name, chat) => {
  describe.each(themes)('in the %s theme', (_t, theme, eink) => {
    it('keeps every code block readable', async () => {
      document.documentElement.setAttribute('data-theme', theme);
      if (eink) document.documentElement.setAttribute('data-eink', 'true');
      const { container } = render(chat(ANSWER));
      await new Promise((resolve) => setTimeout(resolve, 0));

      const codes = [...container.querySelectorAll<HTMLElement>('pre code')];
      expect(codes).toHaveLength(2);
      for (const code of codes) {
        expect(codeContrast(code)).toBeGreaterThanOrEqual(4.5);
      }
    });
  });
});
