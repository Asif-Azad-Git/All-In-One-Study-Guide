# All-in-One University Study Guide

Phase 1: **Online Notes Sharing** — students upload, search, read, bookmark and
download course notes. Password-protected notes are verified server-side and
downloaded through short-lived signed URLs.

Stack: Next.js (App Router) · TypeScript · Tailwind CSS · Shadcn UI (dark
default) · Framer Motion · Lucide · Supabase (Postgres + private Storage) · Vercel.

> **Status (Dec 2026):** Phase 1 Online Notes Sharing is live on `main`. A new homepage UI phase is in active development on the `HomepageAsif` branch (animated preloader, glassy cursor, blank-canvas rebuild with working Upload), with animation work also tracked on `Animation`.

## Features
- Study Hub feed with search, department/semester filters and bookmarks
- `Ctrl+K` global search that opens the note in the reader
- Reader modal with Markdown summary and PDF/Drive preview
- Upload modal: PDF/text file (max 10 MB) or Google Drive link, optional password
- Server-side password verification (`POST /api/notes/verify`) with rate
  limiting; files live in a private bucket and are served via 1-hour signed URLs

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev                  # http://localhost:3000
```

Without Supabase configured the app still runs and shows clearly-labelled
demo notes; uploads and real downloads need the setup below.

## Supabase setup (required for real notes)
1. Create a Supabase project; copy URL + anon key + service-role key into `.env.local`
   (never expose the service-role key as a `NEXT_PUBLIC_` variable).
2. SQL Editor → run `src/lib/supabase/schema.sql`.
3. Storage → create a **private** bucket named `study-notes`
   (10 MB limit; `application/pdf`, `text/plain`, `text/markdown`).

Details: [`docs/role-3-upload-backend.md`](docs/role-3-upload-backend.md).

## API
| Route | Purpose |
| --- | --- |
| `GET /api/notes?department=&semester=&courseCode=&limit=` | Public note list |
| `GET /api/notes/:id` | One public note |
| `POST /api/notes` | Upload (multipart: file or Drive link, optional password) |
| `POST /api/notes/verify` | `{ id, password? }` → signed `downloadUrl` |

## Verify
```bash
npm run lint && npm run build
bash scripts/smoke-test-role3.sh http://127.0.0.1:3000
```

Team ownership and roadmap: [`PROJECT_ROADMAP.md`](PROJECT_ROADMAP.md).


## Archive frontend (KobiTalha branch)

The award-level Archive editorial frontend from the approved Framer design is
implemented in native Next.js components under
`src/components/features/notes/archive/`, with tokens, featured-note data and
motion presets in `src/lib/archive/`. See `docs/archive-frontend.md` for the
design system, animation list and data behaviour. The upload backend and
notes API are unchanged.
