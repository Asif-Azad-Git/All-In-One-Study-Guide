import { NextRequest, NextResponse } from "next/server";
import { getPublicNoteByIdCached, isNoteId } from "@/lib/supabase/notes";

/**
 * GET /api/notes/:id — one public note (no password hash, no private file URL).
 * Download access still goes through POST /api/notes/verify.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Note id is required." }, { status: 400 });
  if (!isNoteId(id)) return NextResponse.json({ error: "Note not found." }, { status: 404 });
  try {
    const note = await getPublicNoteByIdCached(id);
    if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });
    return NextResponse.json(
      { note },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not load note." }, { status: 500 });
  }
}
