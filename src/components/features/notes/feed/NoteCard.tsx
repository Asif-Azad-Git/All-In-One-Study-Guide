"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Bookmark,
  Download,
  FileText,
  File,
  Globe,
  Lock,
  ThumbsUp,
} from "lucide-react";
import type { Note } from "@/types/note";

export function NoteCard({
  note,
  isBookmarked,
  onToggleBookmark,
  onOpen,
}: {
  note: Note;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onOpen: (note: Note) => void;
}) {
  const [upvoted, setUpvoted] = useState(false);

  let FileIcon = FileText;
  if (note.fileType === "drive") FileIcon = Globe;
  if (note.fileType === "text") FileIcon = File;

  function handleBookmark(e: React.MouseEvent) {
    e.stopPropagation();
    onToggleBookmark(note.id);
  }

  function handleUpvote(e: React.MouseEvent) {
    e.stopPropagation();
    setUpvoted(!upvoted);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      onClick={() => onOpen(note)}
      className="group flex cursor-pointer flex-col rounded-2xl border border-white/10 bg-zinc-900/70 p-5 hover:border-white/20 hover:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200">
          <FileIcon className="size-3.5" />
          {note.courseCode}
        </span>
        <div className="flex items-center gap-1">
          {note.isProtected && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 px-2 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-400/20">
              <Lock className="size-3" /> Locked
            </span>
          )}
          <button
            type="button"
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark note"}
            onClick={handleBookmark}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <Bookmark
              className="size-4"
              fill={isBookmarked ? "currentColor" : "none"}
            />
          </button>
        </div>
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-zinc-50 group-hover:underline">
        {note.title}
      </h3>
      <p className="mt-1 text-sm text-zinc-400">
        {note.courseTitle} · {note.department} · {note.semester}
      </p>
      <p className="mt-1 text-xs text-zinc-500">
        by {note.author} · {new Date(note.createdAt).toLocaleDateString()}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {note.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-zinc-400 ring-1 ring-white/10"
          >
            #{tag}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-sm text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="size-4" />
          {note.fileSize} · {note.fileType.toUpperCase()}
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Download className="size-4" /> {note.downloads}
          </span>
          <button
            type="button"
            aria-label="Upvote note"
            onClick={handleUpvote}
            className={
              upvoted
                ? "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-white hover:bg-white/10"
                : "inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-white/10"
            }
          >
            <ThumbsUp
              className="size-4"
              fill={upvoted ? "currentColor" : "none"}
            />
            {upvoted ? note.upvotes + 1 : note.upvotes}
          </button>
        </span>
      </div>
    </motion.article>
  );
}
