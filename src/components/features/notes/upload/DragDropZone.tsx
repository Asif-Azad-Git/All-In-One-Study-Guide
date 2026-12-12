"use client";

import { useRef, useState } from "react";
import { FileText, FileUp, X } from "lucide-react";
import { formatFileSize, validateNoteFile } from "./validation";

interface DragDropZoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  error: string | null;
  onError: (message: string | null) => void;
  disabled?: boolean;
}

export function DragDropZone({ file, onFileChange, error, onError, disabled }: DragDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (next: File | undefined) => {
    if (!next || disabled) return;
    const err = validateNoteFile(next);
    if (err) {
      onError(err);
      return;
    }
    onError(null);
    onFileChange(next);
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a PDF or text file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
          dragging
            ? "border-zinc-50 bg-zinc-800"
            : "border-zinc-700 bg-zinc-900/50 hover:border-zinc-500"
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        <FileUp className="mb-2 size-8 text-zinc-400" aria-hidden />
        <p className="text-sm font-medium text-zinc-100">
          Drag &amp; drop a PDF or text file here, or click to browse
        </p>
        <p className="mt-1 text-xs text-zinc-400">PDF, TXT or MD — max 10 MB</p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
          className="hidden"
          disabled={disabled}
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      {file && (
        <div className="mt-2 flex items-center justify-between rounded-lg bg-zinc-900 px-3 py-2 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-zinc-400" aria-hidden />
            <span className="truncate text-zinc-100">{file.name}</span>
            <span className="shrink-0 text-xs text-zinc-400">{formatFileSize(file.size)}</span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onFileChange(null)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
            aria-label="Remove file"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
