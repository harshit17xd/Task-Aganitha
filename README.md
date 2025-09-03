# Book Finder (Open Library)

A fast, minimal Book Search app for **Alex** (college student persona). Search by **Title / Author / Subject / ISBN / All**, view covers and key details, **sort by year**, apply **year-range filters**, paginate large results, open a **details modal**, and save favorites to a local **Reading List** (via `localStorage`).  
Built with **React + Vite** using the public **Open Library** API — no authentication required.

---

## 🔗 Links

- **Live App (Vercel):** https://open-library-book-finder.vercel.app  
- **Repository (GitHub):** https://github.com/harshit17xd/Task-Aganitha  
- **Working with AI:** A concise collaboration summary is included in this README (see **“🤝 Working with AI”** section).

---

## 🧭 Exercise Chosen

**Book Finder** — using the **Open Library Search API**  
Goal: Help Alex find books quickly in many ways (title, author, subject, ISBN) with a clean, responsive UX and zero setup friction.

---

## ✨ Features

- **Search modes:** Title / Author / Subject / ISBN / All (full text)
- **Sorting:** Relevance (default), **Year ↑ / Year ↓** (client-side)
- **Filters:** Year range (**min**/**max**, client-side)
- **Pagination:** Next / Prev (Open Library returns ~100 items per page)
- **Details modal:** authors, first publish year, subjects, ISBNs
- **Reading List:** add/remove, persisted in `localStorage`
- **UX states:** debounced search, loading skeleton cards, friendly empty/error UI
- **Responsive:** adaptive grid; modal closes with **ESC** and backdrop click
- **Zero extra libs:** just React + Vite + plain CSS (dark theme)

---

## 🧰 Tech Stack

- **Framework:** React (Vite, JavaScript)
- **Styling:** Plain CSS (custom dark theme)
- **Data:** Open Library Search API + Covers

---

## 🗂️ Project Structure

book-finder/
├─ index.html
├─ package.json
├─ vite.config.js
├─ README.md
├─ src/
│ ├─ main.jsx # React entry
│ ├─ App.jsx # App shell, search, filters, grid, modal, reading list
│ └─ index.css # Minimal dark-theme styles
└─ .gitignore



---

## 🔌 API Reference

- **Search**
  - `https://openlibrary.org/search.json?title={title}`
  - `https://openlibrary.org/search.json?author={author}`
  - `https://openlibrary.org/search.json?subject={subject}`
  - `https://openlibrary.org/search.json?isbn={isbn}`
  - `https://openlibrary.org/search.json?q={query}` *(All / full text)*
- **Covers**
  - `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg`

> **Note:** Year filtering and sorting are handled **client-side** using `first_publish_year`. This keeps API usage simple and the UX snappy.

---

## ▶️ Getting Started (Local)

**Prerequisite:** Node **≥ 18** (tested on Node 22)

```bash
# install deps
npm install

# run dev server (http://localhost:5173)
npm run dev

# build for production
npm run build

# preview the production build
npm run preview
