# Role 3 — Note Upload System, Supabase Storage & Server Security

Branch: `KobiTalha` (from `main`). Only Role 3 folders are touched:
`src/components/features/notes/upload/*`, `src/lib/supabase/*`,
`src/app/api/notes/*`, plus `.env.example`, `docs/` and `scripts/` support files.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project values
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service-role key>  # server only, never NEXT_PUBLIC_
```

## Supabase

1. SQL Editor → run `src/lib/supabase/schema.sql` (creates `notes`,
   indexes, `increment_downloads()`, RLS on with **no** anon/authenticated
   policies — only the service-role API routes can touch the table).
2. Storage → create bucket **`study-notes`**, **Private** (Public OFF),
   file-size limit **10 MB**, allowed MIME types:
   `application/pdf`, `text/plain`, `text/markdown`.

### Indexes (heavy traffic)

```sql
create index idx_notes_dept_sem_course on notes (department, semester, course_code);
create index idx_notes_created_at      on notes (created_at desc);
create index idx_notes_course_code     on notes (course_code);
```

## Security model

- Passwords are hashed server-side with scrypt (`scrypt$<salt>$<hash>`,
  random 16-byte salt, 64-byte key) and compared with `timingSafeEqual`.
  Plaintext is never stored, logged, or returned.
- Files live in a **private** bucket. The client never gets a storage path or
  public URL. `POST /api/notes` returns the public note with `fileUrl: ""`;
  `POST /api/notes/verify` checks the password first, then returns a
  **1-hour signed URL** (Drive notes return their Drive link instead).
- All client validation is re-checked on the server (type, 10 MB, Drive host,
  field lengths). Uploads are rate-limited (10/h/IP); verify is 5 attempts /
  15 min per note + IP, with a generic `Invalid password.`

## API

- `POST /api/notes` — multipart submit (file or Drive link, optional password)
- `GET /api/notes?department=CSE&semester=Fall%202026-27&courseCode=CSE%204211`
- `GET /api/notes/:id` — one public note
- `POST /api/notes/verify` — `{ id, password? }` → `{ downloadUrl, fileName, fileType, expiresIn }`

## Test

```bash
npm run build
npm run lint
bash scripts/smoke-test-role3.sh http://127.0.0.1:3000
```

Full Supabase end-to-end (real upload + signed URL) needs Supabase keys in
`.env.local` — it is not covered by the smoke script without them.
