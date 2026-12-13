# Archive Frontend

The homepage replicates the approved Framer design ("All-In-One Study Guide — Award Concept")
in native Next.js components. It is not a flattened image and it does not change the
Role 3 upload backend, `/api/notes`, password verification, or Supabase helpers.

## Design tokens

- Paper `#fafaf7`, ink `#17150f`, mustard `#d9a441`, card `#fffdf6`
- Borders `#e3dccb`, pale cream upload card `#f3e5c3`
- Fraunces display, Space Grotesk body, Space Mono labels

## Sections

Archive navigation with mobile drawer, hero with word reveal and brush underline,
pill search with command-search chip, department/course pick chips, black department
ticker, Featured Notes index cards with washi tape and Save/Saved bookmarks, Archive
filters with sort toggle, Why card, Contribute upload CTA wired to `UploadNoteModal`,
editorial footer and back-to-top button.

## Motion

Hero word-by-word blur reveal, staggered hero sequence, scroll reveal/stagger for
cards, card hover lift + tilt + shadow with spring physics, tap press, marquee ticker
that slows on hover, loop micro-motion on the brand mark and washi tape. Durations stay
within 0.3-0.6s. `prefers-reduced-motion` disables the marquee and reveal transforms.

## Data behaviour

Real notes load from `GET /api/notes?limit=50` through `src/lib/notes-api.ts`.
Until Supabase returns uploads, the six featured Archive notes are the demo fallback.
No user or download counts are invented or displayed on cards.
