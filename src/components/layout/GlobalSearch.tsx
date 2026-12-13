"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Lock, Search } from "lucide-react";
import { mockNotes } from "@/lib/mock-notes";
import { fetchNotes } from "@/lib/notes-api";
import type { Note } from "@/types/note";

/** Navbar (or anything else) opens the palette by dispatching this event. */
export const OPEN_GLOBAL_SEARCH_EVENT = "open-global-search";
/** Fired with `{ slug, note }` detail when a note is chosen; the feed opens it in the reader. */
export const NOTE_SELECTED_EVENT = "note:selected";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [notes, setNotes] = useState<Note[]>(mockNotes);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo<Note[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) =>
      [n.title, n.courseCode, n.courseTitle, n.department, n.author, ...n.tags]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query, notes]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  const select = useCallback(
    (note: Note) => {
      window.dispatchEvent(
        new CustomEvent(NOTE_SELECTED_EVENT, { detail: { slug: note.slug, note } }),
      );
      close();
    },
    [close],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") close();
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_GLOBAL_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_GLOBAL_SEARCH_EVENT, onOpen);
    };
  }, [close]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      fetchNotes().then((apiNotes) => {
        if (apiNotes && apiNotes.length > 0) setNotes(apiNotes);
      });
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#17150f]/45 p-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search notes"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#e3dccb] bg-[#fffdf6] shadow-2xl backdrop-blur-xl"
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#e3dccb] px-4">
              <Search className="size-5 shrink-0 text-[#6f6a5e]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, results.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  } else if (e.key === "Enter" && results[active]) {
                    select(results[active]);
                  }
                }}
                placeholder="Search notes, courses, tags…"
                className="h-14 w-full bg-transparent text-sm outline-none placeholder:text-[#17150f]0"
              />
              <kbd className="shrink-0 rounded border border-[#e3dccb] px-1.5 py-0.5 text-[10px] text-[#6f6a5e]">
                ESC
              </kbd>
            </div>

            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-[#17150f]0">
                  No notes found for “{query}”.
                </li>
              )}
              {results.map((note, i) => (
                <li key={note.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => select(note)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${
                      i === active ? "bg-[#f3e5c3]" : ""
                    }`}
                  >
                    <FileText className="size-5 shrink-0 text-[#6f6a5e]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {note.title}
                      </span>
                      <span className="block truncate text-xs text-[#6f6a5e]">
                        {note.courseCode} · {note.courseTitle} · {note.author}
                      </span>
                    </span>
                    {note.isProtected && (
                      <Lock className="size-4 shrink-0 text-[#9a741f]" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
