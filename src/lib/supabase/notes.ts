import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { Note, NoteFileType } from "@/types/note";
import { getSupabaseServerClient } from "./server";

/** Cache tag for every public notes read. Invalidate it after a write. */
export const NOTES_CACHE_TAG = "notes";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Cheap guard so junk ids 404 without a database round-trip (and no Postgres cast error). */
export function isNoteId(id: string): boolean {
  return UUID_RE.test(id);
}

/** DB row. `password_hash` is internal only — never returned to the client. */
export interface DbNote {
  id: string;
  title: string;
  slug: string;
  department: string;
  semester: string;
  course_code: string;
  course_title: string;
  author: string;
  content: string;
  tags: string[];
  file_path: string | null;
  file_name: string;
  file_size_bytes: number | null;
  file_size: string;
  file_type: NoteFileType;
  drive_url: string | null;
  is_protected: boolean;
  password_hash: string | null;
  upvotes: number;
  downloads: number;
  created_at: string;
}

export interface NewNoteInput {
  id: string;
  title: string;
  slug: string;
  department: string;
  semester: string;
  courseCode: string;
  courseTitle: string;
  author: string;
  content: string;
  tags: string[];
  filePath: string | null;
  fileName: string;
  fileSizeBytes: number | null;
  fileSize: string;
  fileType: NoteFileType;
  driveUrl: string | null;
  isProtected: boolean;
  passwordHash: string | null;
}

/** Public columns only — this is the allow-list that keeps `password_hash` out. */
const PUBLIC_COLUMNS =
  "id,title,slug,department,semester,course_code,course_title,author,content,tags,file_name,file_size,file_type,is_protected,upvotes,downloads,created_at";

export function toPublicNote(row: DbNote): Note {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    department: row.department,
    semester: row.semester,
    courseCode: row.course_code,
    courseTitle: row.course_title,
    author: row.author,
    createdAt: row.created_at,
    upvotes: row.upvotes,
    downloads: row.downloads,
    tags: row.tags ?? [],
    content: row.content,
    // Private storage path / Drive URL are NOT exposed here.
    // Download access is issued only by POST /api/notes/verify.
    fileUrl: "",
    fileName: row.file_name,
    fileSize: row.file_size,
    fileType: row.file_type,
    isProtected: row.is_protected,
  };
}

export async function insertNote(supabase: SupabaseClient, input: NewNoteInput): Promise<DbNote> {
  const { data, error } = await supabase
    .from("notes")
    .insert({
      id: input.id,
      title: input.title,
      slug: input.slug,
      department: input.department,
      semester: input.semester,
      course_code: input.courseCode,
      course_title: input.courseTitle,
      author: input.author,
      content: input.content,
      tags: input.tags,
      file_path: input.filePath,
      file_name: input.fileName,
      file_size_bytes: input.fileSizeBytes,
      file_size: input.fileSize,
      file_type: input.fileType,
      drive_url: input.driveUrl,
      is_protected: input.isProtected,
      password_hash: input.passwordHash,
    })
    .select()
    .single();
  if (error) throw new Error(`Database insert failed: ${error.message}`);
  return data as DbNote;
}

/** Internal lookup — includes `password_hash`. Server only. */
export async function getNoteRowById(supabase: SupabaseClient, id: string): Promise<DbNote | null> {
  if (!isNoteId(id)) return null;
  const { data, error } = await supabase.from("notes").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Database lookup failed: ${error.message}`);
  return (data as DbNote | null) ?? null;
}

export type NoteAccessRow = Pick<
  DbNote,
  "id" | "file_path" | "file_name" | "file_type" | "drive_url" | "is_protected" | "password_hash"
>;

/** Just the columns the download check needs — skips the (large) markdown body. */
export async function getNoteAccessRow(supabase: SupabaseClient, id: string): Promise<NoteAccessRow | null> {
  if (!isNoteId(id)) return null;
  const { data, error } = await supabase
    .from("notes")
    .select("id,file_path,file_name,file_type,drive_url,is_protected,password_hash")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Database lookup failed: ${error.message}`);
  return (data as NoteAccessRow | null) ?? null;
}

export async function getPublicNoteById(supabase: SupabaseClient, id: string): Promise<Note | null> {
  if (!isNoteId(id)) return null;
  const { data, error } = await supabase
    .from("notes")
    .select(PUBLIC_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Database lookup failed: ${error.message}`);
  return data ? toPublicNote(data as DbNote) : null;
}

export interface ListNotesFilter {
  department?: string;
  semester?: string;
  courseCode?: string;
  limit?: number;
}

/** Filtered list — hits the (department, semester, course_code) composite index. */
export async function listPublicNotes(supabase: SupabaseClient, filter: ListNotesFilter): Promise<Note[]> {
  let q = supabase.from("notes").select(PUBLIC_COLUMNS).order("created_at", { ascending: false });
  if (filter.department) q = q.eq("department", filter.department);
  if (filter.semester) q = q.eq("semester", filter.semester);
  if (filter.courseCode) q = q.eq("course_code", filter.courseCode);
  q = q.limit(Math.min(Math.max(filter.limit ?? 20, 1), 50));
  const { data, error } = await q;
  if (error) throw new Error(`Database lookup failed: ${error.message}`);
  return (data as DbNote[]).map(toPublicNote);
}

/**
 * Cached reads (Cache Components `use cache`). Repeated feed / note requests
 * are served from the server cache instead of hitting Supabase every time;
 * POST /api/notes invalidates `NOTES_CACHE_TAG` so new uploads show at once.
 */
export async function listPublicNotesCached(filter: ListNotesFilter): Promise<Note[]> {
  "use cache";
  cacheTag(NOTES_CACHE_TAG);
  cacheLife("minutes");
  return listPublicNotes(getSupabaseServerClient(), filter);
}

export async function getPublicNoteByIdCached(id: string): Promise<Note | null> {
  "use cache";
  cacheTag(NOTES_CACHE_TAG, `note:${id}`);
  cacheLife("minutes");
  return getPublicNoteById(getSupabaseServerClient(), id);
}

export async function incrementDownloads(supabase: SupabaseClient, id: string): Promise<void> {
  // Atomic increment via RPC if `increment_downloads` exists, else a read+update fallback.
  const { error } = await supabase.rpc("increment_downloads", { note_id: id });
  if (!error) return;
  const row = await getNoteRowById(supabase, id);
  if (row) await supabase.from("notes").update({ downloads: row.downloads + 1 }).eq("id", id);
}
