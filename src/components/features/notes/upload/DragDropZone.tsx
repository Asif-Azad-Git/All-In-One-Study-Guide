"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { AlertCircle, CheckCircle2, CloudUpload, FileText, RefreshCw, RotateCcw, X } from "lucide-react";
import { ACCEPTED_MIME_TYPES, FILE_INPUT_ACCEPT, MAX_FILE_SIZE_LABEL, fileExtension, formatFileSize } from "@/lib/notes/file-rules";
import { clearUpload, retryUpload, startUpload, useUploadState, type UploadState } from "./upload-store";

interface DragDropZoneProps {
  disabled?: boolean;
  /** Called after a valid file is accepted (e.g. to pre-fill the title). */
  onFileAccepted?: (file: File) => void;
}

type DragMode = "none" | "accept" | "reject";

/** Best-effort type check while hovering (the real check runs on drop). */
function dragModeFor(e: DragEvent): DragMode {
  const items = Array.from(e.dataTransfer?.items ?? []).filter((i) => i.kind === "file");
  if (!items.length) return "none";
  const t = items[0].type;
  if (!t || t.startsWith("text/") || (ACCEPTED_MIME_TYPES as readonly string[]).includes(t)) return "accept";
  return "reject";
}

function eta(s: Extract<UploadState, { status: "uploading" }>): string {
  if (!s.bytesPerSec || s.loaded === 0) return "Starting…";
  const secs = Math.ceil((s.total - s.loaded) / s.bytesPerSec);
  const speed = `${formatFileSize(Math.round(s.bytesPerSec))}/s`;
  return secs <= 1 ? `${speed} · almost done` : `${speed} · ${secs}s left`;
}

export function DragDropZone({ disabled, onFileAccepted }: DragDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [drag, setDrag] = useState<DragMode>("none");
  /** Rejected replacement while a good file is already attached. */
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const upload = useUploadState();
  const hintId = useId();

  const pick = (file: File | undefined) => {
    if (!file || disabled) return;
    const err = startUpload(file);
    setReplaceError(err && upload.status !== "idle" ? err : null);
    if (!err) onFileAccepted?.(file);
  };
  const browse = () => !disabled && inputRef.current?.click();

  const dragHandlers = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      depth.current++;
      setDrag(dragModeFor(e));
    },
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = disabled ? "none" : "copy";
    },
    onDragLeave: (e: DragEvent) => {
      e.stopPropagation();
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDrag("none");
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      depth.current = 0;
      setDrag("none");
      pick(e.dataTransfer?.files?.[0]);
    },
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={FILE_INPUT_ACCEPT}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      disabled={disabled}
      onChange={(e) => {
        pick(e.target.files?.[0]);
        e.target.value = ""; // allow re-picking the same file
      }}
    />
  );

  // ── File chosen: show it with live upload status ─────────────────────────
  if (upload.status !== "idle") {
    const { file } = upload;
    const ext = fileExtension(file.name).slice(1).toUpperCase() || "FILE";
    const pct =
      upload.status === "uploading"
        ? Math.round((upload.loaded / Math.max(upload.total, 1)) * 100)
        : upload.status === "error"
          ? 0
          : 100;
    const isPdf = ext === "PDF";

    return (
      <div
        {...dragHandlers}
        className={`relative overflow-hidden rounded-2xl border bg-white p-4 transition-colors ${
          drag === "accept" ? "border-[#d9a441] bg-[#fff8e6]" : upload.status === "error" ? "border-red-300" : "border-[#e3dccb]"
        }`}
      >
        {input}
        <div className="flex items-center gap-3">
          <div
            className={`grid size-12 shrink-0 place-items-center rounded-xl font-mono text-[11px] font-bold tracking-wider ${
              isPdf ? "bg-red-50 text-red-600 ring-1 ring-red-200" : "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
            }`}
            aria-hidden
          >
            {ext}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#17150f]" title={file.name}>{file.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6f6a5e]" aria-live="polite">
              <span>{formatFileSize(file.size)}</span>
              <span aria-hidden>·</span>
              {upload.status === "uploading" && <span>Uploading {pct}% — {eta(upload)}</span>}
              {upload.status === "ready" && (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="size-3.5" aria-hidden /> Uploaded — finish the form
                </span>
              )}
              {upload.status === "local" && <span>Ready — uploads when you submit</span>}
              {upload.status === "error" && (
                <span className="inline-flex items-center gap-1 font-medium text-red-600">
                  <AlertCircle className="size-3.5" aria-hidden /> {upload.error}
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {upload.status === "error" && (
              <button type="button" onClick={retryUpload} disabled={disabled}
                className="rounded-lg p-2 text-[#6f6a5e] transition hover:bg-[#f3e5c3] hover:text-[#17150f] disabled:opacity-50"
                aria-label="Retry upload" title="Retry">
                <RotateCcw className="size-4" aria-hidden />
              </button>
            )}
            <button type="button" onClick={browse} disabled={disabled}
              className="rounded-lg p-2 text-[#6f6a5e] transition hover:bg-[#f3e5c3] hover:text-[#17150f] disabled:opacity-50"
              aria-label="Replace file" title="Replace">
              <RefreshCw className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => { setReplaceError(null); clearUpload(); }} disabled={disabled}
              className="rounded-lg p-2 text-[#6f6a5e] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              aria-label="Remove file" title="Remove">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f1ece0]" role="progressbar"
          aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div
            className={`h-full rounded-full transition-[width] duration-200 ease-out ${
              upload.status === "ready" ? "bg-emerald-500" : upload.status === "error" ? "bg-red-400" : "bg-[#d9a441]"
            } ${upload.status === "uploading" && pct === 0 ? "animate-pulse" : ""}`}
            style={{ width: `${upload.status === "uploading" ? Math.max(pct, 3) : pct}%` }}
          />
        </div>

        {replaceError && (
          <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden /> {replaceError} Your current file was kept.
          </p>
        )}

        {drag === "accept" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#fff8e6]/90 text-sm font-semibold text-[#9a741f]">
            Drop to replace
          </div>
        )}
      </div>
    );
  }

  // ── Empty: big drop target ───────────────────────────────────────────────
  const active = drag === "accept";
  const reject = drag === "reject";
  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-describedby={hintId}
        aria-label="Upload a PDF or text file: drop it here or press Enter to browse"
        onClick={browse}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            browse();
          }
        }}
        {...dragHandlers}
        className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#d9a441] focus-visible:ring-offset-2 ${
          reject
            ? "border-red-400 bg-red-50"
            : active
              ? "scale-[1.01] border-[#d9a441] bg-[#fff4d6] shadow-[0_0_0_6px_rgba(217,164,65,0.15)]"
              : "border-[#d8ceb6] bg-white/70 hover:border-[#d9a441] hover:bg-[#fffaf0]"
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        {input}
        <div
          className={`mb-3 grid size-14 place-items-center rounded-2xl transition-all duration-200 ${
            reject ? "bg-red-100 text-red-600" : active ? "-translate-y-1 bg-[#d9a441] text-[#17150f]" : "bg-[#f3e5c3] text-[#9a741f] group-hover:-translate-y-0.5"
          }`}
          aria-hidden
        >
          {reject ? <AlertCircle className="size-7" /> : active ? <FileText className="size-7" /> : <CloudUpload className="size-7" />}
        </div>
        <p className="text-sm font-semibold text-[#17150f]">
          {reject ? "That file type isn't supported" : active ? "Release to upload" : (
            <>Drag &amp; drop your file here, or <span className="text-[#9a741f] underline decoration-[#d9a441] decoration-2 underline-offset-4">browse</span></>
          )}
        </p>
        <p id={hintId} className="mt-1.5 text-xs text-[#6f6a5e]">
          PDF, TXT or MD · up to {MAX_FILE_SIZE_LABEL} · you can also paste a file (Ctrl+V)
        </p>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {["PDF", "TXT", "MD"].map((t) => (
            <span key={t} className="rounded-md border border-[#e3dccb] bg-[#fafaf7] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#6f6a5e]">{t}</span>
          ))}
        </div>
      </div>
      {upload.error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-red-600">
          <AlertCircle className="size-4 shrink-0" aria-hidden /> {upload.error}
        </p>
      )}
    </div>
  );
}
