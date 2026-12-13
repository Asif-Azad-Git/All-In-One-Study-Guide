"use client";

import { File, FileText, FolderOpen } from "lucide-react";
import type { NoteFileType } from "@/types/note";

export function FileTypeMeta({ fileType }: { fileType: NoteFileType }) {
  const Icon = fileType === "drive" ? FolderOpen : fileType === "text" ? File : FileText;
  return (
    <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[#6f6a5e]">
      <Icon className="size-4" /> {fileType.toUpperCase()} • SHARED BY STUDENTS
    </p>
  );
}
