import { bibleMetadata } from './bibleMetadata';

export const allBooks = [...bibleMetadata.oldTestament, ...bibleMetadata.newTestament];

export const DEFAULT_TRANSLATION = 'tamil';

// Add new translations here and drop matching JSON files in public/data/<id>/
export const translations = {
  tamil: { id: 'tamil', name: 'Tamil (தமிழ்)', lang: 'ta' },
};

const cache = new Map();

export const bookUrl = (bookId, translation = DEFAULT_TRANSLATION) =>
  `${import.meta.env.BASE_URL}data/${translation}/${bookId}.json`;

// Loads one book (all chapters); cached in memory and by the service worker.
export function loadBook(bookId, translation = DEFAULT_TRANSLATION) {
  const key = `${translation}/${bookId}`;
  if (!cache.has(key)) {
    const p = fetch(bookUrl(bookId, translation))
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load ${bookId} (HTTP ${res.status})`);
        return res.json();
      })
      .catch(err => {
        cache.delete(key);
        throw err;
      });
    cache.set(key, p);
  }
  return cache.get(key);
}

// Searches every book for the query; returns up to `limit` matches.
export async function searchBible(query, { translation = DEFAULT_TRANSLATION, limit = 200 } = {}) {
  const q = query.trim().toLowerCase();
  if (!q) return { results: [], total: 0 };
  const results = [];
  let total = 0;
  for (const book of allBooks) {
    const data = await loadBook(book.id, translation);
    data.chapters.forEach((verses, ci) => {
      for (const [num, text] of verses) {
        if (text.toLowerCase().includes(q)) {
          total++;
          if (results.length < limit) results.push({ book, chapter: ci + 1, verse: num, text });
        }
      }
    });
  }
  return { results, total };
}
