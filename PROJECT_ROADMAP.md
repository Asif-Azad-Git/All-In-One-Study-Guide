# All-in-One University Study Guide — Roadmap

Phase 1: **Online Notes Sharing** (current). Stack: Next.js (App Router),
TypeScript, Tailwind CSS, Shadcn UI (dark default), Framer Motion, Lucide,
Supabase, Vercel.

## Status (13 Dec 2026)
- ✅ Core layout: glassmorphic Navbar/Footer, `Ctrl+K` GlobalSearch (opens reader)
- ✅ Feed: NoteCard, FilterBar (search/department/semester/bookmarks), Reader modal
- ✅ Upload: UploadNoteModal (file or Drive link, optional password), mounted from Navbar
- ✅ Backend: Supabase schema/RLS, private storage, scrypt password hashing,
  rate limiting, `GET/POST /api/notes`, `GET /api/notes/:id`, `POST /api/notes/verify`
- ✅ Frontend wired to the API (`src/lib/notes-api.ts`); demo notes shown only
  when Supabase is unconfigured or empty
- ⏳ Remaining: configure Supabase project (keys, schema, `study-notes` bucket),
  seed real notes, deploy to Vercel

## Ownership (avoid merge conflicts)
- **Member 1 (Lead):** `PROJECT_ROADMAP.md`, `src/types/note.ts`,
  `src/lib/mock-notes.ts`, `src/components/layout/*`, `src/app/layout.tsx`
- **Member 2:** Note Feed + Reader (`src/components/features/notes/{feed,reader}/*`, `src/app/page.tsx`)
- **Member 3:** Upload + backend (`src/components/features/notes/upload/*`,
  `src/lib/supabase/*`, `src/app/api/notes/*`)

## Shared contract
- Type: `import type { Note } from "@/types/note"` — API notes never include
  `password` or a private file URL; downloads come from `/api/notes/verify`.
- Client API helpers: `fetchNotes()`, `verifyNoteDownload()` in `src/lib/notes-api.ts`.
- GlobalSearch fires `note:selected` (`{ slug, note }`); Navbar Upload fires
  `open-upload-note`. The feed listens for both.
- Demo data: `src/lib/mock-notes.ts` (fallback only, labelled in the UI).
- Dark mode is the default (`dark` class on `<html>`).

## Run
`npm install && npm run dev` — see `README.md` for Supabase setup.
