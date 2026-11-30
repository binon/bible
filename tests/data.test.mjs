import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bibleMetadata } from '../src/bibleMetadata.js';

const books = [...bibleMetadata.oldTestament, ...bibleMetadata.newTestament];
const load = id => JSON.parse(readFileSync(new URL(`../public/data/tamil/${id}.json`, import.meta.url), 'utf8'));

test('66 books (39 OT + 27 NT)', () => {
  assert.equal(bibleMetadata.oldTestament.length, 39);
  assert.equal(bibleMetadata.newTestament.length, 27);
});

for (const book of books) {
  test(`${book.id}: complete chapters and verses in Tamil`, () => {
    const { chapters } = load(book.id);
    assert.equal(chapters.length, book.chapters, 'chapter count');
    chapters.forEach((verses, ci) => {
      assert.ok(Array.isArray(verses) && verses.length > 0, `chapter ${ci + 1} missing`);
      let expected = 1;
      for (const [num, text] of verses) {
        const [start, end] = String(num).split('-').map(Number);
        assert.equal(start, expected, `${book.id} ${ci + 1}: verse gap at ${num}`);
        expected = (end ?? start) + 1;
        assert.ok(/[\u0B80-\u0BFF]/.test(text), `${book.id} ${ci + 1}:${num} has no Tamil text`);
        assert.ok(!text.includes('\\'), `${book.id} ${ci + 1}:${num} has USFM markup`);
      }
    });
  });
}

test('known references', () => {
  assert.equal(load('exodus').chapters[0].length, 22);
  assert.equal(load('genesis').chapters[0].length, 31);
  assert.equal(load('psalms').chapters.length, 150);
});
