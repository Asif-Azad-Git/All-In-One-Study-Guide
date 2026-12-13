"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen } from "lucide-react";
import type { Note } from "@/types/note";
import { NoteCard } from "@/components/features/notes/feed/NoteCard";

export function NotesGrid({ notes, bookmarks, onToggleBookmark, onOpen }: {
  notes: (Note & { topics?: string })[]; bookmarks: string[];
  onToggleBookmark: (id: string) => void; onOpen: (note: Note) => void;
}) {
  if (notes.length === 0) {
    return (
      <div className="mt-10 rounded-[20px] border border-dashed border-[#d8d0bd] bg-[#fffdf6] p-12 text-center">
        <BookOpen className="mx-auto size-8 text-[#9a741f]" />
        <p className="mt-3 font-display text-2xl text-[#17150f]">No notes match</p>
        <p className="mt-1 text-sm text-[#6f6a5e]">Try a different search, department, or course pick.</p>
      </div>
    );
  }
  return (
    <motion.div layout className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      <AnimatePresence mode="popLayout">
        {notes.map((note, i) => (
          <NoteCard key={note.id} note={note} index={i}
            isBookmarked={bookmarks.includes(note.id)}
            onToggleBookmark={onToggleBookmark} onOpen={onOpen} />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
