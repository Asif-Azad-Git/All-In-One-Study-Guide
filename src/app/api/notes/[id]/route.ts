import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicNoteById } from "@/lib/supabase/notes";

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
  try {
    const note = await getPublicNoteById(getSupabaseServerClient(), id);
    if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });
    return NextResponse.json({ note });
  } catch {
    return NextResponse.json({ error: "Could not load note." }, { status: 500 });
  }
}
