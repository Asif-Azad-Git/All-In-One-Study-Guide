"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Note } from "@/types/note";
import { Button } from "@/components/ui/button";
import { DragDropZone } from "./DragDropZone";
import { PasswordToggleForm } from "./PasswordToggleForm";
import { isValidDriveLink, validateNoteFile } from "./validation";

interface UploadNoteModalProps {
  open: boolean;
  onClose: () => void;
  /** Called with the created public note (no password, no private file URL). */
  onSuccess?: (note: Note) => void;
}

const inputClass =
  "w-full rounded-lg border border-[#e3dccb] bg-[#fafaf7] px-3 py-2 text-sm text-[#17150f] outline-none placeholder:text-[#17150f]0 focus:border-zinc-400";

export function UploadNoteModal({ open, onClose, onSuccess }: UploadNoteModalProps) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [source, setSource] = useState<"file" | "drive">("file");
  const [file, setFile] = useState<File | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [protectedOn, setProtectedOn] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const reset = () => {
    setTitle(""); setAuthor(""); setDepartment(""); setSemester("");
    setCourseCode(""); setCourseTitle(""); setContent(""); setTags("");
    setSource("file"); setFile(null); setDriveUrl(""); setFileError(null);
    setProtectedOn(false); setPassword(""); setConfirmPassword(""); setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (source === "file") {
      if (!file) return setError("Please choose a PDF or text file, or switch to Google Drive.");
      const err = validateNoteFile(file);
      if (err) return setError(err);
    } else if (!isValidDriveLink(driveUrl)) {
      return setError("Please paste a valid Google Drive link (https://drive.google.com/…).");
    }
    if (protectedOn) {
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (password !== confirmPassword) return setError("Passwords do not match.");
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("title", title.trim());
      form.append("author", author.trim());
      form.append("department", department.trim());
      form.append("semester", semester.trim());
      form.append("courseCode", courseCode.trim());
      form.append("courseTitle", courseTitle.trim());
      form.append("content", content);
      form.append("tags", tags);
      form.append("source", source);
      if (source === "file" && file) form.append("file", file);
      if (source === "drive") form.append("driveUrl", driveUrl.trim());
      if (protectedOn) form.append("password", password);

      const res = await fetch("/api/notes", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Upload failed. Please try again.");

      const note = data.note as Note;
      reset();
      onSuccess?.(note);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#17150f]/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Upload a note"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-[#fafaf7] p-6 text-[#17150f] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">Upload a note</h2>
            <p className="text-sm text-[#6f6a5e]">Share a PDF / text file, or a Google Drive link.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-[#6f6a5e] hover:bg-[#f3e5c3] hover:text-[#17150f]">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="note-title" className="mb-1 block text-sm font-medium">Title *</label>
              <input id="note-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Compiler Design — Lexical Analysis" className={inputClass} disabled={submitting} />
            </div>
            <div>
              <label htmlFor="note-author" className="mb-1 block text-sm font-medium">Author *</label>
              <input id="note-author" required value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Your name" className={inputClass} disabled={submitting} />
            </div>
            <div>
              <label htmlFor="note-department" className="mb-1 block text-sm font-medium">Department *</label>
              <input id="note-department" required value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. CSE" className={inputClass} disabled={submitting} />
            </div>
            <div>
              <label htmlFor="note-semester" className="mb-1 block text-sm font-medium">Semester *</label>
              <input id="note-semester" required value={semester} onChange={(e) => setSemester(e.target.value)} placeholder="e.g. Fall 2026-27" className={inputClass} disabled={submitting} />
            </div>
            <div>
              <label htmlFor="note-course-code" className="mb-1 block text-sm font-medium">Course code *</label>
              <input id="note-course-code" required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g. CSE 4211" className={inputClass} disabled={submitting} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="note-course-title" className="mb-1 block text-sm font-medium">Course title *</label>
              <input id="note-course-title" required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="e.g. Compiler Design" className={inputClass} disabled={submitting} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="note-tags" className="mb-1 block text-sm font-medium">Tags <span className="font-normal text-[#6f6a5e]">(comma-separated, optional)</span></label>
              <input id="note-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="compiler, nfa, quiz" className={inputClass} disabled={submitting} />
            </div>
          </div>

          <div>
            <label htmlFor="note-summary" className="mb-1 block text-sm font-medium">
              Quick summary <span className="font-normal text-[#6f6a5e]">(Markdown)</span> *
            </label>
            <textarea
              id="note-summary" required rows={5} value={content} maxLength={5000}
              onChange={(e) => setContent(e.target.value)}
              placeholder={"## Lexical Analysis\n\nConverts source code into **tokens**…"}
              className={`${inputClass} font-mono resize-y`} disabled={submitting}
            />
            <p className="mt-1 text-right text-xs text-[#17150f]0">{content.length}/5000</p>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">File source *</legend>
            <div className="mb-3 flex gap-2" role="tablist" aria-label="File source">
              {(["file", "drive"] as const).map((s) => (
                <button
                  key={s} type="button" role="tab" aria-selected={source === s}
                  onClick={() => { setSource(s); setError(null); }}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${source === s ? "border-[#17150f] bg-[#17150f] text-[#fafaf7]" : "border-[#e3dccb] text-[#3d392f] hover:border-[#d9a441]"}`}
                  disabled={submitting}
                >
                  {s === "file" ? "Device upload" : "Google Drive link"}
                </button>
              ))}
            </div>
            {source === "file" ? (
              <DragDropZone file={file} onFileChange={setFile} error={fileError} onError={setFileError} disabled={submitting} />
            ) : (
              <div>
                <label htmlFor="note-drive" className="mb-1 block text-sm text-[#3d392f]">Google Drive link</label>
                <input id="note-drive" type="url" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} placeholder="https://drive.google.com/file/d/…/view" className={inputClass} disabled={submitting} />
                <p className="mt-1 text-xs text-[#17150f]0">Make sure the Drive file is shared as “Anyone with the link”.</p>
              </div>
            )}
          </fieldset>

          <PasswordToggleForm
            enabled={protectedOn} password={password} confirmPassword={confirmPassword}
            onEnabledChange={setProtectedOn} onPasswordChange={setPassword} onConfirmChange={setConfirmPassword}
            disabled={submitting}
          />

          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Uploading…" : "Upload note"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
