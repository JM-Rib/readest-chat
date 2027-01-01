// eslint-disable-next-line @typescript-eslint/no-require-imports
const lunr = require('lunr') as typeof import('lunr');

// Accents, apostrophes and punctuation become plain word breaks, both when a
// book is indexed and when a question is searched, so "église" matches "l’église"
// and a question can't be read as lunr syntax (":", "-", "*").
export const normalizeLexical = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ');

export const lexicalQuery = (query: string): string => normalizeLexical(query).trim();

export const buildLexicalIndex = (
  chunks: { id: string; text: string; chapterTitle?: string | null }[],
): lunr.Index =>
  lunr(function (this: lunr.Builder) {
    this.ref('id');
    this.field('text');
    this.field('chapterTitle');
    this.pipeline.remove(lunr.stemmer);
    this.searchPipeline.remove(lunr.stemmer);
    for (const chunk of chunks)
      this.add({
        id: chunk.id,
        text: normalizeLexical(chunk.text),
        chapterTitle: normalizeLexical(chunk.chapterTitle ?? ''),
      });
  });
