# All-in-One University Study Guide — Roadmap

Phase 1: Note Sharing Platform. Stack: Next.js (App Router), TypeScript,
Tailwind CSS, Shadcn UI (dark default), Framer Motion, Lucide, Supabase, Vercel.

## Ownership (avoid merge conflicts)
- **Member 1 (Lead, `feat/core-layout`):** `PROJECT_ROADMAP.md`, `src/types/note.ts`,
  `src/lib/mock-notes.ts`, `src/components/layout/*`, `src/app/layout.tsx`
- **Member 2:** Note Feed cards + Reader modal (`src/components/features/notes/*`, `src/app/page.tsx`)
- **Member 3:** Upload form (`src/components/features/notes/*`)

## Shared contract
- Import the type: `import type { Note } from "@/types/note"`
- Sample data: `import { mockNotes } from "@/lib/mock-notes"` (4 notes: 1 protected PDF,
  2 public PDF/Drive, 1 text). Swap for Supabase later; keep the `Note` shape.
- Global search (`Ctrl+K`) fires `window` event `note:selected` with `{ slug }` —
  Member 2 can open the Reader modal from it.
- Dark mode is the default (`dark` class on `<html>` in `src/app/layout.tsx`).

## Run
`npm install && npm run dev`
