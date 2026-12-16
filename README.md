# All-in-One University Study Guide

A notes-sharing platform built for students of **American International
University-Bangladesh (AIUB)**. Students upload, browse, search, read, and
download course notes — with optional password protection verified
server-side and files served through short-lived signed URLs.

> **Current branch status (`HomepageAsif`):** the homepage is being rebuilt
> step by step on top of a clean blank canvas. After the animated preloader,
> the page currently shows only the **Upload** option (fully working). The
> complete notes feed/reader experience lives on `main`; homepage animation
> work lives on `Animation`. See [Branches](#branches).

## Key features

- **Notes sharing workflow** — upload PDF/text files (max 10 MB) or Google
  Drive links, with title, department, semester, course code/title, tags,
  and an optional password.
- **Browse & search** — note feed with search, department/semester filters,
  and bookmarks; `Ctrl+K` global search that opens a note directly in the
  reader. *(On `main`; being rebuilt on `HomepageAsif`.)*
- **Reader** — modal reader with note summary and PDF/Drive preview.
  *(On `main`.)*
- **Password-protected notes** — passwords are hashed (scrypt) and verified
  server-side via `POST /api/notes/verify` with rate limiting; files live
  in a private Supabase Storage bucket and are downloaded through 1-hour
  signed URLs. Plaintext passwords never reach the browser.
- **Demo fallback** — without Supabase configured, the app still runs and
  shows clearly-labelled demo notes.
- **Custom GPU-friendly 2.5D animation** — a cinematic preloader
  (`PreloaderIntro`): AIUB campus background, falling water drop with a
  360° splash and ripple, an animated water wave with a student walking
  edge-to-edge, falling study items (books, laptops, pens, calculators),
  and a gradient `LOADING` pill with a 0–100% counter. Plus a desktop
  glassy 3D cursor with a round magnifier lens and per-letter heading
  scaling (`GlassCursor`, `MagnifyText`). Animations use GPU
  `transform`/`opacity` and inline SVG only, stay smooth on low-end
  devices, and respect `prefers-reduced-motion`.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4, Shadcn UI, Lucide icons |
| Animation | Framer Motion + custom CSS/SVG/`requestAnimationFrame` |
| Backend / DB | Supabase (Postgres with RLS) via `@supabase/supabase-js` |
| File storage | Supabase Storage, private `study-notes` bucket |
| API | Next.js route handlers (`/api/notes`, `/api/notes/verify`) |
| Deployment target | Vercel |

## Project structure

```
src/
  app/
    page.tsx              Homepage (blank canvas + Upload on HomepageAsif)
    layout.tsx            Root layout, fonts (Fraunces, Space Grotesk/Mono)
    globals.css           Tailwind + theme tokens
    api/notes/            Notes API routes (list/create, [id], verify)
  components/
    features/
      home/               PreloaderIntro, GlassCursor, MagnifyText
      notes/
        archive/          Archive-style homepage sections (main)
        feed/             Note cards + filter bar
        reader/           Note reader + password unlock modals
        upload/           Upload modal, drag-drop zone, validation
    layout/               Navbar, Footer, GlobalSearch (Ctrl+K)
    ui/                   Shadcn UI primitives
  lib/
    notes-api.ts          Client helpers for /api/notes + verify
    mock-notes.ts         Labelled demo notes (fallback)
    archive/              Archive design tokens/motion helpers
    supabase/             Client/server helpers, schema.sql, storage,
                          password hashing, rate limiting
  types/note.ts           Shared Note type
docs/                     Role/backend + archive frontend notes
public/images/            Local preloader background goes here (see below)
```

## Branches

| Branch | Purpose |
| --- | --- |
| `main` | Stable app: Online Notes Sharing wired end-to-end (feed, reader, upload, search) with labelled demo fallback |
| `Animation` | Homepage animation work: preloader + glassy cursor on top of the full homepage |
| `HomepageAsif` | Homepage rebuild from a blank canvas (preloader + cursor intact, only Upload for now), branched from `Animation` |

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy the example file and fill in your own Supabase project values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Never commit `.env.local`, and never expose the service-role key as a
`NEXT_PUBLIC_` variable. Without these values the app runs in demo mode.

### 3. Supabase setup (required for real uploads/downloads)

1. Create a Supabase project and copy its URL, anon key, and service-role
   key into `.env.local`.
2. Run `src/lib/supabase/schema.sql` once in the Supabase SQL editor
   (creates the notes table and row-level-security policies).
3. Create a **private** Storage bucket named exactly `study-notes`
   (10 MB file limit; PDF/text/markdown types).
4. Restart the dev server. The demo label disappears once real notes load.

### 4. Preloader background image (optional, local only)

Drop your campus photo at `public/images/loading-image.jpg`
(`.jpeg`/`.webp`/`.png` also work). It is intentionally **not committed**
to the repo; without it, a built-in SVG scene is shown instead.

### 5. Run

```bash
npm run dev      # development server at http://localhost:3000
npm run build    # production build
npm run start    # serve the production build
npm run lint     # ESLint
```

## API overview

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/notes` | `GET` | List notes |
| `/api/notes` | `POST` | Create/upload a note |
| `/api/notes/[id]` | `GET` | Fetch a single note |
| `/api/notes/verify` | `POST` | Verify a note password and return a signed download URL |

## Team workflow

Built by a 3-person Git team with clear file-ownership boundaries
(core layout/types, feed/reader, upload/backend) to avoid merge conflicts.
Homepage experiments happen on dedicated branches (`Animation`,
`HomepageAsif`) and only merge to `main` when ready.
