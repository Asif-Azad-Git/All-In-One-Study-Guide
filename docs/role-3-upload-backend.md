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

- `POST /api/notes/upload-url` — `{ fileName, fileSize, fileType }` → `{ uploadUrl, contentType, ticket }`
  (validates the file, reserves a note id, returns a one-time signed Storage upload URL)
- `DELETE /api/notes/upload-url` — `{ ticket }` → removes an uploaded-but-never-submitted file
- `POST /api/notes` — JSON `{ ...fields, source: "file", uploadTicket }` (fast path),
  JSON/multipart `{ ...fields, source: "drive", driveUrl }`, or multipart `{ ...fields, file }` (fallback)
- `GET /api/notes?department=CSE&semester=Fall%202026-27&courseCode=CSE%204211` (server-cached, `s-maxage=30`)
- `GET /api/notes/:id` — one public note (server-cached)
- `POST /api/notes/verify` — `{ id, password? }` → `{ downloadUrl, fileName, fileType, expiresIn }`

## Fast upload flow

1. The user drops a file (on the drop zone, anywhere on the page, or pastes it).
2. The browser immediately asks `/api/notes/upload-url` for a signed URL and PUTs the
   file **straight to Supabase Storage** with live progress — while the form is still being filled.
3. On submit only a small JSON body is sent. The server verifies the HMAC-signed
   upload ticket (so nobody can attach someone else's path), checks the object
   really exists and is ≤ 10 MB, hashes the password in parallel, inserts the row,
   and invalidates the `notes` cache tag.
4. If the direct upload is blocked (CORS/network), the client falls back to the
   classic multipart POST through `/api/notes` automatically.

Files never pass through the Next.js server on the fast path, so there is no
serverless body-size limit and no double upload.

## Test

```bash
npm run build
npm run lint
bash scripts/smoke-test-role3.sh http://127.0.0.1:3000
```

Full Supabase end-to-end (real upload + signed URL) needs Supabase keys in
`.env.local` — it is not covered by the smoke script without them.
