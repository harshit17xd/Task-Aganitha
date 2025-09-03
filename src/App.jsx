import { useEffect, useMemo, useRef, useState } from "react";

const API = "https://openlibrary.org/search.json";

const DEFAULT_QUERY = {
  term: "harry potter",
  type: "title",
  sort: "relevance",
  yearMin: "",
  yearMax: "",
  page: 1
};

/** Persist arbitrary state in localStorage */
function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(val));
  }, [key, val]);
  return [val, setVal];
}

/** Build Open Library search URL based on the current query */
function buildURL({ term, type, yearMin, yearMax, page, sort }) {
  const params = new URLSearchParams();
  const q = term.trim();

  if (!q) {
    params.set("q", "bestsellers");
  } else {
    if (type === "all") params.set("q", q);
    if (type === "title") params.set("title", q);
    if (type === "author") params.set("author", q);
    if (type === "subject") params.set("subject", q);
    if (type === "isbn") params.set("isbn", q);
  }

  if (yearMin) params.set("first_publish_year>= ", yearMin);
  if (yearMax) params.set("first_publish_year<= ", yearMax);

  params.set("page", String(page));
  return `${API}?${params.toString()}`;
}

/** Sort a docs array by the chosen strategy */
function sortDocs(docs, sort) {
  if (sort === "relevance") return docs;
  if (sort === "year-asc") {
    return [...docs].sort(
      (a, b) => (a.first_publish_year ?? 99999) - (b.first_publish_year ?? 99999)
    );
  }
  if (sort === "year-desc") {
    return [...docs].sort(
      (a, b) => (b.first_publish_year ?? -99999) - (a.first_publish_year ?? -99999)
    );
  }
  return docs;
}

/** Debounce a changing value to reduce API calls */
function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/** App shell: search, fetch, filters, results, reading list, modal */
export default function App() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const debouncedQuery = useDebouncedValue(query, 400);

  const [data, setData] = useState({ docs: [], numFound: 0 });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const [readingList, setReadingList] = useLocalStorage("reading-list", []);
  const [openBook, setOpenBook] = useState(null);

  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    async function run() {
      setStatus("loading");
      setError("");
      try {
        const url = buildURL(debouncedQuery);
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (ignore) return;

        const filtered = json.docs.filter((d) => {
          const y = d.first_publish_year ?? null;
          const min = debouncedQuery.yearMin ? Number(debouncedQuery.yearMin) : null;
          const max = debouncedQuery.yearMax ? Number(debouncedQuery.yearMax) : null;
          if (min !== null && (y === null || y < min)) return false;
          if (max !== null && (y === null || y > max)) return false;
          return true;
        });

        setData({ docs: filtered, numFound: json.numFound });
        setStatus("success");
      } catch (e) {
        if (ignore) return;
        if (e.name === "AbortError") return;
        setError(e.message || "Something went wrong");
        setStatus("error");
      }
    }

    run();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [debouncedQuery]);

  const sortedDocs = useMemo(
    () => sortDocs(data.docs, debouncedQuery.sort),
    [data.docs, debouncedQuery.sort]
  );

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil((data.numFound || 0) / 100));
  }, [data.numFound]);

  function handleAddToList(book) {
    const exists = readingList.find((b) => b.key === book.key);
    if (!exists) {
      setReadingList([{ ...book }, ...readingList]);
    }
  }

  function handleRemoveFromList(key) {
    setReadingList(readingList.filter((b) => b.key !== key));
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Book Finder</h1>
        <p className="subtitle">Search by title, author, subject, or ISBN. Save favorites.</p>
      </header>

      <SearchBar query={query} setQuery={setQuery} />
      <Filters query={query} setQuery={setQuery} />

      <section className="content">
        <aside className="sidebar">
          <ReadingList items={readingList} onRemove={handleRemoveFromList} />
        </aside>

        <main className="results">
          {status === "loading" && <SkeletonList />}
          {status === "error" && (
            <div className="error">
              <p>Oops: {error}</p>
              <button onClick={() => setQuery({ ...query })}>Retry</button>
            </div>
          )}
          {status === "success" && (
            <>
              <div className="meta">
                <div>
                  <strong>Results:</strong> ~{data.numFound.toLocaleString()}
                </div>
                <Pagination
                  page={query.page}
                  totalPages={totalPages}
                  onPrev={() => setQuery((q) => ({ ...q, page: Math.max(1, q.page - 1) }))}
                  onNext={() =>
                    setQuery((q) => ({ ...q, page: Math.min(totalPages, q.page + 1) }))
                  }
                />
              </div>

              {sortedDocs.length === 0 ? (
                <div className="empty">No books matched your filters.</div>
              ) : (
                <ul className="grid">
                  {sortedDocs.map((b) => (
                    <li
                      className="card"
                      key={b.key || b.cover_edition_key || b.title + Math.random()}
                    >
                      <Cover coverId={b.cover_i} title={b.title} />
                      <div className="card-body">
                        <h3 className="title" title={b.title}>
                          {b.title}
                        </h3>
                        <div className="authors">
                          {(b.author_name || []).slice(0, 3).join(", ") || "Unknown author"}
                        </div>
                        <div className="muted">
                          First published: {b.first_publish_year ?? "—"}
                        </div>
                        <div className="tags">
                          {(b.subject || []).slice(0, 3).map((s) => (
                            <span className="tag" key={s}>
                              {s}
                            </span>
                          ))}
                        </div>
                        <div className="row">
                          <button className="btn" onClick={() => setOpenBook(b)}>
                            Details
                          </button>
                          <button
                            className="btn primary"
                            onClick={() =>
                              handleAddToList({
                                key:
                                  b.key ||
                                  (b.seed?.find((s) => s.startsWith("/works/")) ?? b.title),
                                title: b.title,
                                author: (b.author_name || [])[0] || "Unknown",
                                cover_i: b.cover_i,
                                year: b.first_publish_year ?? null
                              })
                            }
                          >
                            + Reading List
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="meta bottom">
                <Pagination
                  page={query.page}
                  totalPages={totalPages}
                  onPrev={() => setQuery((q) => ({ ...q, page: Math.max(1, q.page - 1) }))}
                  onNext={() =>
                    setQuery((q) => ({ ...q, page: Math.min(totalPages, q.page + 1) }))
                  }
                />
              </div>
            </>
          )}
        </main>
      </section>

      {openBook && (
        <Modal onClose={() => setOpenBook(null)} title={openBook.title}>
          <BookDetails book={openBook} />
        </Modal>
      )}

      <footer className="footer">
        <span>Built with Open Library • No auth needed</span>
      </footer>
    </div>
  );
}

/** Search bar with mode selector and submit */
function SearchBar({ query, setQuery }) {
  const [term, setTerm] = useState(query.term);
  const selectRef = useRef(null);

  useEffect(() => setTerm(query.term), [query.term]);

  function submit(e) {
    e.preventDefault();
    setQuery((q) => ({ ...q, term, page: 1 }));
  }

  return (
    <form className="searchbar" onSubmit={submit}>
      <div className="input-group">
        <select
          ref={selectRef}
          value={query.type}
          onChange={(e) => setQuery((q) => ({ ...q, type: e.target.value, page: 1 }))}
        >
          <option value="title">Title</option>
          <option value="author">Author</option>
          <option value="subject">Subject</option>
          <option value="isbn">ISBN</option>
          <option value="all">All (full text)</option>
        </select>
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search books…"
          aria-label="Search books"
        />
      </div>
      <button className="btn primary" type="submit">
        Search
      </button>
    </form>
  );
}

/** Sort + year range filters */
function Filters({ query, setQuery }) {
  return (
    <div className="filters">
      <div className="row">
        <label className="label">Sort</label>
        <select
          value={query.sort}
          onChange={(e) => setQuery((q) => ({ ...q, sort: e.target.value }))}
        >
          <option value="relevance">Relevance</option>
          <option value="year-asc">Year ↑</option>
          <option value="year-desc">Year ↓</option>
        </select>
      </div>

      <div className="row">
        <label className="label">Year</label>
        <input
          type="number"
          placeholder="Min"
          value={query.yearMin}
          onChange={(e) => setQuery((q) => ({ ...q, yearMin: e.target.value, page: 1 }))}
        />
        <span className="hyphen">—</span>
        <input
          type="number"
          placeholder="Max"
          value={query.yearMax}
          onChange={(e) => setQuery((q) => ({ ...q, yearMax: e.target.value, page: 1 }))}
        />
      </div>
    </div>
  );
}

/** Pager controls for API pages */
function Pagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="pagination">
      <button className="btn" onClick={onPrev} disabled={page <= 1}>
        ← Prev
      </button>
      <span className="muted">
        Page {page} / {totalPages}
      </span>
      <button className="btn" onClick={onNext} disabled={page >= totalPages}>
        Next →
      </button>
    </div>
  );
}

/** Renders a book cover or a placeholder */
function Cover({ coverId, title }) {
  const src = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
  return (
    <div className="cover">
      {src ? <img src={src} alt={`${title} cover`} loading="lazy" /> : <div className="placeholder" />}
    </div>
  );
}

/** Simple portal-less modal with ESC/overlay close */
function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/** Compact details view for a selected book */
function BookDetails({ book }) {
  return (
    <div className="book-details">
      <div className="split">
        <Cover coverId={book.cover_i} title={book.title} />
        <div>
          <h4>{book.title}</h4>
          <div className="muted">Authors: {(book.author_name || []).join(", ") || "Unknown"}</div>
          <div className="muted">First published: {book.first_publish_year ?? "—"}</div>
          {book.edition_count != null && <div className="muted">Editions: {book.edition_count}</div>}
          {!!book.language?.length && <div className="muted">Languages: {book.language.join(", ")}</div>}
        </div>
      </div>

      {!!book.subject?.length && (
        <>
          <h5 style={{ marginTop: "1rem" }}>Subjects</h5>
          <div className="tags">
            {book.subject.slice(0, 12).map((s) => (
              <span className="tag" key={s}>
                {s}
              </span>
            ))}
          </div>
        </>
      )}

      {!!book.isbn?.length && (
        <>
          <h5 style={{ marginTop: "1rem" }}>ISBNs</h5>
          <div className="wrap">
            {book.isbn.slice(0, 10).map((i) => (
              <code className="chip" key={i}>
                {i}
              </code>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Saved favorites list stored in localStorage */
function ReadingList({ items, onRemove }) {
  return (
    <div className="panel">
      <h3>Reading List</h3>
      {items.length === 0 ? (
        <div className="muted small">No saved books yet.</div>
      ) : (
        <ul className="list">
          {items.map((b) => (
            <li key={b.key} className="list-item">
              <div className="mini-cover">
                {b.cover_i ? (
                  <img
                    src={`https://covers.openlibrary.org/b/id/${b.cover_i}-S.jpg`}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="mini-placeholder" />
                )}
              </div>
              <div className="grow">
                <div className="small bold">{b.title}</div>
                <div className="tiny muted">{b.author}</div>
              </div>
              <button className="btn" onClick={() => onRemove(b.key)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Loading placeholders while fetching results */
function SkeletonList() {
  return (
    <ul className="grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <li className="card skeleton" key={i}>
          <div className="cover shimmer" />
          <div className="card-body">
            <div className="line shimmer" />
            <div className="line shimmer short" />
            <div className="line shimmer tiny" />
          </div>
        </li>
      ))}
    </ul>
  );
}
