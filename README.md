# Book Finder (Open Library)

Search books by **title, author, subject, or ISBN**. Sort by year, filter by year range, paginate results, open a details modal, and save favorites to a local **Reading List** (localStorage).  
Built with **React + Vite**, no auth, using the public **Open Library** API.

---

## Links
- **Live App:** <ADD_AFTER_VERCEL_DEPLOY>
- **Repository:** https://github.com/harshit17xd/Task-Aganitha
- **Working with AI (ChatGPT):** <PASTE_THIS_CONVERSATION_SHARE_LINK>

---

## Features
- Search modes: **Title / Author / Subject / ISBN / All**
- **Client-side filters:** Year **min/max**
- **Sort:** Relevance (API default), **Year ↑ / Year ↓**
- **Pagination:** Prev / Next (≈100 results per API page)
- **Details modal:** authors, year, subjects, ISBNs
- **Reading List:** add/remove, persisted in **localStorage**
- **States:** loading skeletons, error UI
- **Responsive** layout, keyboard ESC closes modal

---

## Tech Stack
- React + Vite (JavaScript)
- Plain CSS (no framework)
- Open Library Search API + Covers

---

## API
- Search (examples):
  - `https://openlibrary.org/search.json?title={title}`
  - `https://openlibrary.org/search.json?author={author}`
  - `https://openlibrary.org/search.json?subject={subject}`
  - `https://openlibrary.org/search.json?isbn={isbn}`
  - `https://openlibrary.org/search.json?q={query}` (full text)
- Covers:
  - `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg`

> Note: Year filtering is handled **client-side** using the `first_publish_year` field.

---

## Getting Started (Local)

**Prerequisite:** Node **>= 18** (tested on Node 22)

```bash
npm install
npm run dev
