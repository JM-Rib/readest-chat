import { describe, test, expect } from 'vitest';
import { buildLexicalIndex, lexicalQuery } from '@/services/ai/utils/lexical';

const chunks = [
  { id: '1', text: 'Il a été élevé à côté de l’église, près du château.', chapterTitle: 'Un' },
  { id: '2', text: 'The old castle stood near the church.', chapterTitle: 'Two' },
];

describe('lexical index', () => {
  test('finds French words with accents and apostrophes', () => {
    const index = buildLexicalIndex(chunks);
    expect(index.search(lexicalQuery('église')).map((r) => r.ref)).toEqual(['1']);
    expect(index.search(lexicalQuery('château')).map((r) => r.ref)).toEqual(['1']);
    expect(index.search(lexicalQuery('l’église')).map((r) => r.ref)).toEqual(['1']);
    expect(index.search(lexicalQuery('ete')).map((r) => r.ref)).toEqual(['1']);
  });

  test('punctuation and search syntax in a question do not break the search', () => {
    const index = buildLexicalIndex(chunks);
    expect(() => index.search(lexicalQuery('Who is the king: near-by *church* -x'))).not.toThrow();
    expect(index.search(lexicalQuery('what about the church?')).map((r) => r.ref)).toContain('2');
  });
});
