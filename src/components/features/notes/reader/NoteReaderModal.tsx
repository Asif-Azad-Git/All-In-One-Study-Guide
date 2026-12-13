"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, FileText, Lock, X } from "lucide-react";
import type { Note } from "@/types/note";
import { Button, buttonVariants } from "@/components/ui/button";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    }
    if (p.startsWith("`") && p.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-white/10 px-1 py-0.5 text-[0.85em]">
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function Markdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const out: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("## ")) {
      out.push(
        <h3 key={i} className="mt-4 text-base font-semibold text-zinc-50 first:mt-0">
          {renderInline(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith("# ")) {
      out.push(
        <h2 key={i} className="mt-4 text-lg font-semibold text-zinc-50 first:mt-0">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else if (line.startsWith("> ")) {
      out.push(
        <blockquote key={i} className="mt-2 border-l-2 border-white/20 pl-3 text-zinc-400">
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
        if (!/^[-: ]+$/.test(cells.join(""))) rows.push(cells);
        i++;
      }
      i--;
      out.push(
        <table key={i} className="mt-2 w-full text-sm">
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className="border-b border-white/10">
                {r.map((c, ci) => (
                  <td key={ci} className="py-1.5 pr-3 text-zinc-300">
                    {renderInline(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    } else if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        items.push(lines[i].slice(2));
        i++;
      }
      i--;
      out.push(
        <ul key={i} className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-300">
          {items.map((t, li) => (
            <li key={li}>{renderInline(t)}</li>
          ))}
        </ul>
      );
    } else if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      i--;
      out.push(
        <ol key={i} className="mt-2 list-decimal space-y-1 pl-5 text-sm text-zinc-300">
          {items.map((t, li) => (
            <li key={li}>{renderInline(t)}</li>
          ))}
        </ol>
      );
    } else if (line.trim()) {
      out.push(
        <p key={i} className="mt-2 text-sm leading-relaxed text-zinc-300">
          {renderInline(line)}
        </p>
      );
    }
    i++;
  }

  return <div>{out}</div>;
}

function getPreview(note: Note) {
  if (note.fileType === "drive") return note.fileUrl.replace("/view", "/preview");
  if (note.fileType === "pdf" && note.fileUrl) return note.fileUrl;
  return null;
}

export function NoteReaderModal({
  note,
  isUnlocked,
  downloadUrl,
  onRequestDownload,
  onClose,
}: {
  note: Note | null;
  isUnlocked: boolean;
  /** Signed URL from POST /api/notes/verify, when available. */
  downloadUrl?: string;
  onRequestDownload?: (note: Note) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const preview = note ? (downloadUrl && note.fileType === "pdf" ? downloadUrl : getPreview(note)) : null;
  const effectiveDownloadUrl = downloadUrl || note?.fileUrl || "";
  const locked = !!note?.isProtected && !isUnlocked;

  return (
    <AnimatePresence>
      {note && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={note.title}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-zinc-900 sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-full bg-white/10 px-2 py-0.5">
                    {note.courseCode}
                  </span>
                  <span>
                    {note.department} · {note.semester}
                  </span>
                  {note.isProtected && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Lock className="size-3" /> Protected
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-semibold text-zinc-50">{note.title}</h2>
                <p className="mt-0.5 text-sm text-zinc-400">
                  by {note.author} · {note.fileSize} · {note.downloads} downloads
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close reader"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid flex-1 gap-0 overflow-y-auto md:grid-cols-2">
              <div className="p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                  <FileText className="size-4" /> Summary
                </h3>
                <Markdown content={note.content} />
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-zinc-400 ring-1 ring-white/10"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 p-5 md:border-l md:border-t-0">
                <h3 className="text-sm font-semibold text-zinc-200">Preview</h3>
                {preview ? (
                  <iframe
                    src={preview}
                    title={`${note.title} preview`}
                    className="mt-3 h-[320px] w-full rounded-xl border border-white/10 bg-zinc-950 md:h-[420px]"
                  />
                ) : (
                  <p className="mt-3 rounded-xl border border-white/10 bg-zinc-950 p-4 text-sm text-zinc-400">
                    No file preview for this text note — the full summary is on the left.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-white/10 p-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              {locked ? (
                <Button disabled>
                  <Download className="size-4" /> Unlock to download
                </Button>
              ) : effectiveDownloadUrl ? (
                  <a
                    href={effectiveDownloadUrl}
                    download={note.fileName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({})}
                  >
                    <Download className="size-4" /> Download
                  </a>
              ) : onRequestDownload ? (
                <Button onClick={() => onRequestDownload(note)}>
                  <Download className="size-4" /> Download
                </Button>
              ) : (
                <Button disabled>
                  <Download className="size-4" /> No file attached
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
