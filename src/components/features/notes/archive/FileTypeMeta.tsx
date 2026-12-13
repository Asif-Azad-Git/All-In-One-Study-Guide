"use client";

import { FileType, HardDrive, NotebookText } from "lucide-react";
import type { NoteFileType } from "@/types/note";

const FILE_META = {
  pdf: { Icon: FileType, label: "PDF", badge: "border-[#d9a441] bg-[#f3e5c3] text-[#17150f]" },
  text: { Icon: NotebookText, label: "TEXT", badge: "border-[#e3dccb] bg-[#fffdf6] text-[#6f6a5e]" },
  drive: { Icon: HardDrive, label: "DRIVE", badge: "border-[#17150f] bg-[#17150f] text-[#fafaf7]" },
} as const;

export function FileTypeMeta({ fileType }: { fileType: NoteFileType }) {
  const { Icon, label, badge } = FILE_META[fileType];
  return (
    <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[#6f6a5e]">
      <span className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] font-bold ${badge}`}>
        <Icon className="size-3.5" aria-hidden /> {label}
      </span>
      • SHARED BY STUDENTS
    </p>
  );
}
