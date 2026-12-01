import { useEffect, useState } from 'react';
import { bibleMetadata } from './bibleMetadata';
import { allBooks, loadBook, searchBible } from './bibleStore';
import './App.css';

function App() {
  const [selectedBook, setSelectedBook] = useState(allBooks[0].id);
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [bookData, setBookData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(null);
  const [highlight, setHighlight] = useState(null);

  const bookIndex = allBooks.findIndex(b => b.id === selectedBook);
  const currentBookMeta = allBooks[bookIndex];

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    loadBook(selectedBook)
      .then(data => {
        if (cancelled) return;
        setBookData(data);
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [selectedBook, reloadKey]);

  const verses = status === 'ready' ? bookData?.chapters[selectedChapter - 1] : null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (verses && highlight) {
      document.getElementById(`v-${highlight}`)?.scrollIntoView({ block: 'center' });
    }
  }, [selectedBook, selectedChapter, verses]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (bookId, chapter, verse = null) => {
    setSelectedBook(bookId);
    setSelectedChapter(chapter);
    setHighlight(verse);
  };

  const prev = () => {
    if (selectedChapter > 1) goTo(selectedBook, selectedChapter - 1);
    else if (bookIndex > 0) goTo(allBooks[bookIndex - 1].id, allBooks[bookIndex - 1].chapters);
  };
  const next = () => {
    if (selectedChapter < currentBookMeta.chapters) goTo(selectedBook, selectedChapter + 1);
    else if (bookIndex < allBooks.length - 1) goTo(allBooks[bookIndex + 1].id, 1);
  };
  const isFirst = bookIndex === 0 && selectedChapter === 1;
  const isLast = bookIndex === allBooks.length - 1 && selectedChapter === currentBookMeta.chapters;

  const runSearch = async e => {
    e.preventDefault();
    if (!query.trim()) return setSearch(null);
    setSearch({ loading: true });
    try {
      setSearch({ ...(await searchBible(query)), query: query.trim() });
    } catch {
      setSearch({ error: true });
    }
  };

  const openResult = r => {
    goTo(r.book.id, r.chapter, r.verse);
    setSearch(null);
  };

  const navButtons = (
    <div className="chapter-nav">
      <button onClick={prev} disabled={isFirst}>← Previous</button>
      <button onClick={next} disabled={isLast}>Next →</button>
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <h1>📖 Holy Bible</h1>
        <p>தமிழ் வேதாகமம் / Tamil Bible</p>
      </header>

      <nav className="navigation">
        <div className="nav-controls">
          <div className="nav-group">
            <label htmlFor="book-select">Book</label>
            <select id="book-select" value={selectedBook} onChange={e => goTo(e.target.value, 1)}>
              <optgroup label="Old Testament / பழைய ஏற்பாடு">
                {bibleMetadata.oldTestament.map(book => (
                  <option key={book.id} value={book.id}>{book.name.english} / {book.name.tamil}</option>
                ))}
              </optgroup>
              <optgroup label="New Testament / புதிய ஏற்பாடு">
                {bibleMetadata.newTestament.map(book => (
                  <option key={book.id} value={book.id}>{book.name.english} / {book.name.tamil}</option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="nav-group">
            <label htmlFor="chapter-select">Chapter</label>
            <select
              id="chapter-select"
              value={selectedChapter}
              onChange={e => goTo(selectedBook, parseInt(e.target.value))}
            >
              {Array.from({ length: currentBookMeta.chapters }, (_, i) => i + 1).map(n => (
                <option key={n} value={n}>Chapter {n}</option>
              ))}
            </select>
          </div>

          <form className="nav-group search-group" onSubmit={runSearch}>
            <label htmlFor="search-input">Search / தேடு</label>
            <div className="search-row">
              <input
                id="search-input"
                type="search"
                value={query}
                placeholder="தமிழ் சொல்…"
                onChange={e => setQuery(e.target.value)}
              />
              <button type="submit">Search</button>
            </div>
          </form>
        </div>
      </nav>

      <div className="verses-container">
        {search ? (
          <div className="search-results">
            <div className="chapter-header">
              <h2>Search results</h2>
              <button onClick={() => setSearch(null)}>← Back to reading</button>
            </div>
            {search.loading && <p className="status">Searching the Bible… / தேடுகிறது…</p>}
            {search.error && <p className="status error">Search failed. Please check your connection and try again.</p>}
            {!search.loading && !search.error && (
              <>
                <p className="status">
                  {search.total} match{search.total === 1 ? '' : 'es'} for “{search.query}”
                  {search.total > search.results.length && ` (showing first ${search.results.length})`}
                </p>
                {search.results.map(r => (
                  <button key={`${r.book.id}-${r.chapter}-${r.verse}`} className="search-result" onClick={() => openResult(r)}>
                    <strong>{r.book.name.tamil} {r.chapter}:{r.verse}</strong>
                    <span className="verse-text tamil">{r.text}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        ) : (
          <>
            <div className="chapter-header">
              <h2>{currentBookMeta.name.tamil} / {currentBookMeta.name.english}</h2>
              <p>அதிகாரம் / Chapter {selectedChapter}</p>
            </div>

            {status === 'loading' && <p className="status">Loading… / ஏற்றுகிறது…</p>}
            {status === 'error' && (
              <div className="no-verses">
                <h3>Unable to load this book</h3>
                <p>Please check your connection and try again.</p>
                <button onClick={() => setReloadKey(k => k + 1)}>Retry</button>
              </div>
            )}
            {status === 'ready' && !verses && (
              <div className="no-verses"><h3>This chapter does not exist.</h3></div>
            )}
            {verses && (
              <>
                {navButtons}
                {verses.map(([num, text]) => (
                  <div key={num} id={`v-${num}`} className={`verse${String(num) === String(highlight) ? ' highlight' : ''}`}>
                    <span className="verse-number">{num}</span>
                    <span className="verse-text tamil">{text}</span>
                  </div>
                ))}
                {navButtons}
              </>
            )}
          </>
        )}
      </div>
      <footer className="footer">
        Tamil Bible © FreeBiblesIndia, CC BY-SA 4.0 — original work available at{' '}
        <a href="http://www.freebiblesindia.in">freebiblesindia.in</a>
      </footer>
    </div>
  );
}

export default App;
