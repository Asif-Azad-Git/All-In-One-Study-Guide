"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Lock } from "lucide-react";
import type { Note } from "@/types/note";
import { WashiTape } from "@/components/features/notes/archive/WashiTape";
import { SaveBookmarkButton } from "@/components/features/notes/archive/SaveBookmarkButton";
import { FileTypeMeta } from "@/components/features/notes/archive/FileTypeMeta";
import { archiveSpring, archiveTap } from "@/lib/archive/motion";

type CardNote = Note & { topics?: string };

export function NoteCard({ note, index = 0, isBookmarked, onToggleBookmark, onOpen }: {
  note: CardNote; index?: number; isBookmarked: boolean;
  onToggleBookmark: (id: string) => void; onOpen: (note: Note) => void;
}) {
  const reduce = useReducedMotion();
  const topics = note.topics ?? note.tags.slice(0, 3).join(" • ").toUpperCase();
  return (
    <motion.article layout initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ ...archiveSpring, delay: (index % 3) * 0.08 }}
      whileHover={reduce ? undefined : { y: -7, scale: 1.01, rotate: -0.65, backgroundColor: "#fffaf0", boxShadow: "0 24px 50px rgba(23,21,15,0.13)" }}
      whileTap={{ scale: 0.98 }} onClick={() => onOpen(note)}
      className="group relative flex min-h-[300px] cursor-pointer flex-col rounded-[20px] border border-[#e3dccb] bg-[#fffdf6] p-6 pt-7 shadow-[0_10px_30px_rgba(23,21,15,0.06)]">
      <WashiTape index={index} />
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-lg border border-[#17150f]/70 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.1em] text-[#17150f]">
          COURSE CODE: {note.courseCode}
        </span>
        <SaveBookmarkButton saved={isBookmarked} onToggle={() => onToggleBookmark(note.id)} />
      </div>
      <h3 className="mt-6 font-display text-[30px] font-medium leading-[1.08] tracking-[-0.01em] text-[#17150f] group-hover:underline group-hover:decoration-[#d9a441] group-hover:decoration-2 group-hover:underline-offset-4">
        {note.title}
      </h3>
      <p className="mt-4 font-mono text-[11px] font-bold leading-relaxed tracking-[0.1em] text-[#3d392f]">{topics}</p>
      {note.isProtected && (
        <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f3e5c3] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.1em] text-[#7a5c14]">
          <Lock className="size-3" /> PASSWORD PROTECTED
        </p>
      )}
      <div className="mt-auto pt-8">
        <FileTypeMeta fileType={note.fileType} />
        <div className="mt-4 border-t border-[#e3dccb] pt-3.5">
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#6f6a5e]">
            TAGS:&nbsp;&nbsp;{note.tags.slice(0, 3).map((t) => `#${t.toUpperCase()}`).join("  •  ")}
          </p>
        </div>
      </div>
      <motion.span aria-hidden="true" className="sr-only" transition={archiveTap} />
    </motion.article>
  );
}
