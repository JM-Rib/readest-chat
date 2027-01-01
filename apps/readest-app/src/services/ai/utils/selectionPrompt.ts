// The passage is quoted so the model reads it as the text to discuss.
export const buildSelectionPrompt = (passage: string, intro: string): string =>
  `${intro}:\n\n${passage
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')}`;
