"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, GraduationCap } from "lucide-react";
import { mockNotes } from "@/lib/mock-notes";
import type { Note } from "@/types/note";
import { NoteCard } from "@/components/features/notes/feed/NoteCard";
import { FilterBar } from "@/components/features/notes/feed/FilterBar";
import { NoteReaderModal } from "@/components/features/notes/reader/NoteReaderModal";
import { PasswordUnlockModal } from "@/components/features/notes/reader/PasswordUnlockModal";
import { NOTE_SELECTED_EVENT } from "@/components/layout/GlobalSearch";
import { OPEN_UPLOAD_EVENT } from "@/components/layout/Navbar";
import { UploadNoteModal } from "@/components/features/notes/upload";
import { fetchNotes, verifyNoteDownload } from "@/lib/notes-api";

const BOOKMARK_KEY = "study-guide-bookmarks";
const BOOKMARKS_EVENT = "study-guide-bookmarks-changed";
let bookmarkCache = "[]";
function subscribeBookmarks(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(BOOKMARKS_EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(BOOKMARKS_EVENT, cb); };
}
function getBookmarksSnapshot() {
  try { bookmarkCache = localStorage.getItem(BOOKMARK_KEY) ?? "[]"; } catch { /* keep cache */ }
  return bookmarkCache;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All");
  const [semester, setSemester] = useState("All");
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const bookmarksJson = useSyncExternalStore(subscribeBookmarks, getBookmarksSnapshot, () => "[]");
  const bookmarks: string[] = JSON.parse(bookmarksJson);
  const [selected, setSelected] = useState<Note | null>(null);
  const [unlockTarget, setUnlockTarget] = useState<Note | null>(null);
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<Note[]>(mockNotes);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [downloadUrls, setDownloadUrls] = useState<Record<string, string>>({});

  function toggleBookmark(id: string) {
    let next: string[];
    if (bookmarks.includes(id)) {
      next = bookmarks.filter((b) => b !== id);
    } else {
      next = [...bookmarks, id];
    }
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(BOOKMARKS_EVENT));
  }

  const departments = [...new Set(notes.map((n) => n.department))].sort();
  const semesters = [...new Set(notes.map((n) => n.semester))].sort();

  const q = query.trim().toLowerCase();
  const filtered = notes.filter((n) => {
    if (department !== "All" && n.department !== department) return false;
    if (semester !== "All" && n.semester !== semester) return false;
    if (showBookmarksOnly && !bookmarks.includes(n.id)) return false;
    if (!q) return true;
    const hay = [n.title, n.courseCode, n.courseTitle, n.author, ...n.tags]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  function openNote(note: Note) {
    if (note.isProtected && !unlockedIds.includes(note.id)) {
      setUnlockTarget(note);
    } else {
      setSelected(note);
    }
  }

  useEffect(() => {
    function onNoteSelected(e: Event) {
      const detail = (e as CustomEvent<{ slug: string; note?: Note }>).detail;
      const note = detail?.note ?? notes.find((n) => n.slug === detail?.slug);
      if (note) openNote(note);
    }
    window.addEventListener(NOTE_SELECTED_EVENT, onNoteSelected);
    return () => window.removeEventListener(NOTE_SELECTED_EVENT, onNoteSelected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockedIds]);

  useEffect(() => {
    const open = () => setUploadOpen(true);
    window.addEventListener(OPEN_UPLOAD_EVENT, open);
    if (window.location.hash === "#upload") open();
    return () => window.removeEventListener(OPEN_UPLOAD_EVENT, open);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchNotes().then((apiNotes) => {
      if (cancelled) return;
      if (apiNotes && apiNotes.length > 0) {
        setNotes(apiNotes);
        setUsingDemoData(false);
      } else {
        // Supabase not configured / no notes yet — keep demo notes visible.
        setUsingDemoData(true);
      }
    });
    return () => { cancelled = true; };
  }, []);

  async function requestDownload(note: Note) {
    const result = await verifyNoteDownload(note.id);
    if (result.ok) {
      setDownloadUrls((prev) => ({ ...prev, [note.id]: result.downloadUrl }));
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
    }
  }

  const totalDownloads = notes.reduce((s, n) => s + n.downloads, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4"
      >
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
          <GraduationCap className="size-4" /> All-in-One University Study Guide
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          Study Hub
        </h1>
        <p className="max-w-2xl text-zinc-400">
          Find course notes, read the summary instantly, and download the full
          file. Locked notes need their password first.
        </p>
        {usingDemoData && (
          <p className="w-fit rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-200">
            Showing demo notes — connect Supabase (see README) to load real uploads.
          </p>
        )}
        <div className="flex gap-6 text-sm text-zinc-400">
          <span>
            <strong className="text-zinc-50">{notes.length}</strong> notes
          </span>
          <span>
            <strong className="text-zinc-50">{departments.length}</strong> departments
          </span>
          <span>
            <strong className="text-zinc-50">{totalDownloads}</strong> downloads
          </span>
          <span>
            <strong className="text-zinc-50">{bookmarks.length}</strong> bookmarked
          </span>
        </div>
      </motion.header>

      <div id="notes" className="mt-8">
        <FilterBar
          query={query}
          onQueryChange={setQuery}
          department={department}
          onDepartmentChange={setDepartment}
          semester={semester}
          onSemesterChange={setSemester}
          departments={departments}
          semesters={semesters}
          showBookmarksOnly={showBookmarksOnly}
          onToggleBookmarksOnly={() => setShowBookmarksOnly(!showBookmarksOnly)}
          resultCount={filtered.length}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-white/10 p-10 text-center">
          <BookOpen className="mx-auto size-8 text-zinc-500" />
          <p className="mt-3 font-medium text-zinc-200">No notes match</p>
          <p className="mt-1 text-sm text-zinc-500">
            Try a different search, department, semester, or clear bookmarks-only.
          </p>
        </div>
      ) : (
        <motion.div layout className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                isBookmarked={bookmarks.includes(note.id)}
                onToggleBookmark={toggleBookmark}
                onOpen={openNote}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <NoteReaderModal
        note={selected}
        isUnlocked={selected ? unlockedIds.includes(selected.id) : false}
        downloadUrl={selected ? downloadUrls[selected.id] : undefined}
        onRequestDownload={requestDownload}
        onClose={() => setSelected(null)}
      />
      <UploadNoteModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={(note) => { setUsingDemoData(false); setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id && !n.id.startsWith("note-"))]); }}
      />
      <PasswordUnlockModal
        key={unlockTarget?.id ?? "none"}
        note={unlockTarget}
        onClose={() => setUnlockTarget(null)}
        onUnlocked={(note, downloadUrl) => {
          if (downloadUrl) setDownloadUrls((prev) => ({ ...prev, [note.id]: downloadUrl }));
          setUnlockedIds([...new Set([...unlockedIds, note.id])]);
          setUnlockTarget(null);
          setSelected(note);
        }}
      />
    </div>
  );
}
