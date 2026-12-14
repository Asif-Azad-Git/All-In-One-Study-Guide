"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Note } from "@/types/note";
import { featuredNotes } from "@/lib/archive/featured-notes";
import { ArchiveHero } from "@/components/features/notes/archive/ArchiveHero";
import { DepartmentTicker } from "@/components/features/notes/archive/DepartmentTicker";
import { FeaturedHeading } from "@/components/features/notes/archive/FeaturedHeading";
import { NotesGrid } from "@/components/features/notes/archive/NotesGrid";
import { WhyStudentsLoveIt } from "@/components/features/notes/archive/WhyStudentsLoveIt";
import { UploadCta } from "@/components/features/notes/archive/UploadCta";
import { BackToTop } from "@/components/features/notes/archive/BackToTop";
import { FilterBar, type ArchiveCategory } from "@/components/features/notes/feed/FilterBar";
import { NoteReaderModal } from "@/components/features/notes/reader/NoteReaderModal";
import { PasswordUnlockModal } from "@/components/features/notes/reader/PasswordUnlockModal";
import { NOTE_SELECTED_EVENT } from "@/components/layout/GlobalSearch";
import { OPEN_UPLOAD_EVENT } from "@/components/layout/Navbar";
import { UploadNoteModal } from "@/components/features/notes/upload";
import { fetchNotes, verifyNoteDownload } from "@/lib/notes-api";
import { PreloaderIntro } from "@/components/features/home/PreloaderIntro";
import { GlassCursor } from "@/components/features/home/GlassCursor";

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
  const [category, setCategory] = useState<ArchiveCategory>("ALL");
  const [sortNewest, setSortNewest] = useState(false);
  const [activePick, setActivePick] = useState("DEPT: CSE");
  const bookmarksJson = useSyncExternalStore(subscribeBookmarks, getBookmarksSnapshot, () => "[]");
  const bookmarks: string[] = JSON.parse(bookmarksJson);
  const [selected, setSelected] = useState<Note | null>(null);
  const [unlockTarget, setUnlockTarget] = useState<Note | null>(null);
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<(Note & { topics?: string })[]>(featuredNotes);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [downloadUrls, setDownloadUrls] = useState<Record<string, string>>({});
  const [usingDemoData, setUsingDemoData] = useState(true);
  const [downloadError, setDownloadError] = useState("");

  function toggleBookmark(id: string) {
    const next = bookmarks.includes(id) ? bookmarks.filter((b) => b !== id) : [...bookmarks, id];
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(BOOKMARKS_EVENT));
  }

  function handlePick(pick: string) {
    setActivePick(pick);
    if (pick.startsWith("COURSE: ")) { setQuery(pick.replace("COURSE: ", "")); setCategory("ALL"); return; }
    setQuery("");
    const dept = pick.replace("DEPT: ", "");
    setCategory(dept === "CSE" ? "COMPUTER SCIENCE" : dept === "EEE" ? "ENGINEERING" : dept === "MATH" ? "MATHEMATICS" : "ALL");
    if (dept === "BBA") setQuery("BBA");
  }

  const q = query.trim().toLowerCase();
  const filtered = notes.filter((n) => {
    if (category === "COMPUTER SCIENCE" && n.department !== "CSE") return false;
    if (category === "ENGINEERING" && n.department !== "EEE") return false;
    if (category === "MATHEMATICS" && !["MATH", "MATHEMATICS"].includes(n.department)) return false;
    if (!q) return true;
    return [n.title, n.courseCode, n.courseTitle, n.department, n.author, ...n.tags].join(" ").toLowerCase().includes(q);
  }).sort((a, b) => (sortNewest || category === "RECENT"
    ? +new Date(b.createdAt) - +new Date(a.createdAt)
    : b.downloads - a.downloads));

  function openNote(note: Note) {
    if (note.isProtected && !unlockedIds.includes(note.id)) setUnlockTarget(note);
    else setSelected(note);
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
  }, [unlockedIds, notes]);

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
      }
    });
    return () => { cancelled = true; };
  }, []);

  async function requestDownload(note: Note) {
    const result = await verifyNoteDownload(note.id);
    if (!result.ok) {
      setDownloadError(
        usingDemoData
          ? "Demo note — connect Supabase (see README) for real downloads."
          : result.error,
      );
      return;
    }
    setDownloadError("");
    if (result.ok) {
      setDownloadUrls((prev) => ({ ...prev, [note.id]: result.downloadUrl }));
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="bg-[#fafaf7] text-[#17150f]">
      <PreloaderIntro />
      <GlassCursor />
      <ArchiveHero query={query} onQueryChange={setQuery} activePick={activePick} onPick={handlePick} />
      <DepartmentTicker />
      <section id="notes" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-14 sm:px-6 lg:px-10">
        <FeaturedHeading />
        {usingDemoData && (
          <p className="mt-4 w-fit rounded-full border border-[#e3dccb] bg-white/60 px-3 py-1 text-xs text-[#6b6455]">
            Showing demo notes — connect Supabase (see README) to load real uploads.
          </p>
        )}
        {downloadError && (
          <p role="alert" className="mt-3 w-fit rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs text-red-700">
            {downloadError}
          </p>
        )}
        <NotesGrid notes={filtered} bookmarks={bookmarks} onToggleBookmark={toggleBookmark} onOpen={openNote} />
        <div className="mt-12 border-y border-[#e3dccb] py-5">
          <FilterBar category={category} onCategoryChange={setCategory}
            sortLabel={sortNewest ? "NEWEST" : "MOST DOWNLOADED"}
            onToggleSort={() => setSortNewest(!sortNewest)} resultCount={filtered.length} />
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <WhyStudentsLoveIt />
          <UploadCta />
        </div>
      </section>
      <BackToTop />
      <NoteReaderModal note={selected}
        isUnlocked={selected ? unlockedIds.includes(selected.id) : false}
        downloadUrl={selected ? downloadUrls[selected.id] : undefined}
        onRequestDownload={requestDownload} onClose={() => setSelected(null)} />
      <UploadNoteModal open={uploadOpen} onClose={() => setUploadOpen(false)}
        onSuccess={(note) => { setUsingDemoData(false); setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id && !n.id.startsWith("archive-"))]); }} />
      <PasswordUnlockModal key={unlockTarget?.id ?? "none"} note={unlockTarget}
        onClose={() => setUnlockTarget(null)}
        onUnlocked={(note, downloadUrl) => {
          if (downloadUrl) setDownloadUrls((prev) => ({ ...prev, [note.id]: downloadUrl }));
          setUnlockedIds([...new Set([...unlockedIds, note.id])]);
          setUnlockTarget(null); setSelected(note);
        }} />
    </div>
  );
}
