// Converts Tamil USFM files (FreeBiblesIndia/Tamil_Bible, CC BY-SA 4.0) into
// per-book JSON files under public/data/tamil/.
// Usage: node scripts/build-data.mjs <path-to-usfm-dir>
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bibleMetadata } from '../src/bibleMetadata.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = process.argv[2];
if (!srcDir) {
  console.error('Usage: node scripts/build-data.mjs <usfm-dir>');
  process.exit(1);
}

const books = [...bibleMetadata.oldTestament, ...bibleMetadata.newTestament];
const files = readdirSync(srcDir).filter(f => f.endsWith('.usfm')).sort();
if (files.length !== books.length) throw new Error(`Expected ${books.length} USFM files, found ${files.length}`);

const clean = s =>
  s
    .replace(/\\(f|x)\s[\s\S]*?\\\1\*/g, '') // footnotes / cross references
    .replace(/\\\+?[a-z]+\d*\*?/g, '') // remaining inline markers
    .replace(/\s+/g, ' ')
    .trim();

const outDir = join(root, 'public', 'data', 'tamil');
mkdirSync(outDir, { recursive: true });

files.forEach((file, i) => {
  const book = books[i];
  const text = readFileSync(join(srcDir, file), 'utf8').replace(/\r/g, '');
  const chapters = [];
  let current = null;
  let verse = null;
  const flush = () => {
    if (verse && current) current.push([verse.n, clean(verse.t)]);
    verse = null;
  };
  for (const line of text.split('\n')) {
    let m;
    if ((m = line.match(/^\\c (\d+)/))) {
      flush();
      current = [];
      chapters[Number(m[1]) - 1] = current;
    } else if ((m = line.match(/^\\v (\d+(?:-\d+)?) ?(.*)$/))) {
      flush();
      verse = { n: /-/.test(m[1]) ? m[1] : Number(m[1]), t: m[2] };
    } else if (verse && /^\\(c|s\d?|r|d|cl|ms\d?|mr|b|sp|i\w*|h\d?|toc\d|mt\d?)\b/.test(line)) {
      flush();
    } else if (verse) {
      verse.t += ' ' + line.replace(/^\\(q\d?|m|pi?|fp|li\d?) ?/, '');
    }
  }
  flush();
  writeFileSync(join(outDir, `${book.id}.json`), JSON.stringify({ id: book.id, chapters }));
  console.log(`${book.id}: ${chapters.length} chapters`);
});
