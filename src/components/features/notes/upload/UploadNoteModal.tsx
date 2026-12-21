"use client";

import { useEffect, useEffectEvent, useRef, useState, type DragEvent, type FormEvent } from "react";
import { CheckCircle2, Link2, Loader2, Upload, X } from "lucide-react";
import type { Note } from "@/types/note";
import { Button } from "@/components/ui/button";
import { isValidDriveLink, titleFromFileName } from "@/lib/notes/file-rules";
import { DragDropZone } from "./DragDropZone";
import { PasswordToggleForm } from "./PasswordToggleForm";
import { clearUpload, getUploadState, startUpload, submitNote, useUploadState } from "./upload-store";

interface UploadNoteModalProps {
  open: boolean;
  onClose: () => void;
  /** Called with the created public note (no password, no private file URL). */
  onSuccess?: (note: Note) => void;
}

const DRAFT_KEY = "study-guide:upload-draft";
const PROFILE_KEY = "study-guide:uploader";
const TEXT_FIELDS = ["title", "author", "department", "semester", "courseCode", "courseTitle", "tags", "content", "driveUrl"] as const;
/** Remembered across uploads so regular contributors don't retype them. */
const PROFILE_FIELDS = ["author", "department", "semester"] as const;

const DEPARTMENTS = ["CSE", "EEE", "BBA", "English", "Architecture", "Civil", "Mechanical", "Economics", "Law", "Pharmacy"];
function semesterOptions(): string[] {
  const y = new Date().getFullYear();
  return [y, y - 1].flatMap((year) => {
    const span = `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
    return [`Fall ${span}`, `Summer ${span}`, `Spring ${span}`];
  });
}

const inputClass =
  "w-full rounded-xl border border-[#e3dccb] bg-white px-3 py-2.5 text-sm text-[#17150f] outline-none transition placeholder:text-[#a8a194] focus:border-[#d9a441] focus:ring-2 focus:ring-[#d9a441]/25 disabled:opacity-60";
const labelClass = "mb-1 block text-sm font-medium text-[#17150f]";

function readJson(storage: Storage | undefined, key: string): Record<string, string> {
  try {
    return JSON.parse(storage?.getItem(key) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** Saved draft (this tab) on top of the remembered uploader profile. */
function loadDefaults(): Record<string, string> {
  if (typeof window === "undefined") return {};
  return { ...readJson(window.localStorage, PROFILE_KEY), ...readJson(window.sessionStorage, DRAFT_KEY) };
}

/** Textarea with its own counter state, so typing re-renders only this field. */
function SummaryField({ defaultValue, disabled }: { defaultValue: string; disabled: boolean }) {
  const [len, setLen] = useState(defaultValue.length);
  return (
    <div>
      <label htmlFor="note-summary" className={labelClass}>
        Quick summary <span className="font-normal text-[#6f6a5e]">(Markdown)</span> *
      </label>
      <textarea
        id="note-summary" name="content" required rows={4} maxLength={5000} defaultValue={defaultValue}
        onInput={(e) => setLen(e.currentTarget.value.length)}
        placeholder={"## Lexical Analysis\n\nConverts source code into **tokens**…"}
        className={`${inputClass} resize-y font-mono`} disabled={disabled}
      />
      <p className={`mt-1 text-right text-xs ${len > 4800 ? "text-[#b45309]" : "text-[#6f6a5e]"}`}>{len}/5000</p>
    </div>
  );
}

/** Subscribes to upload progress on its own — the form never re-renders per tick. */
function SubmitButton({ submitting, source }: { submitting: boolean; source: "file" | "drive" }) {
  const upload = useUploadState();
  let label = "Publish note";
  if (submitting) {
    label =
      source === "file" && upload.status === "uploading"
        ? `Uploading ${Math.round((upload.loaded / Math.max(upload.total, 1)) * 100)}%…`
        : "Publishing…";
  }
  return (
    <Button type="submit" disabled={submitting} className="h-10 min-w-36 rounded-xl bg-[#17150f] px-5 text-[#fafaf7] hover:bg-[#2b2820]">
      {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
      {label}
    </Button>
  );
}

export function UploadNoteModal({ open, onClose, onSuccess }: UploadNoteModalProps) {
  if (!open) return null;
  return <UploadNoteDialog onClose={onClose} onSuccess={onSuccess} />;
}

function UploadNoteDialog({ onClose, onSuccess }: Omit<UploadNoteModalProps, "open">) {
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [defaults, setDefaults] = useState(loadDefaults);
  const [formKey, setFormKey] = useState(0); // bump to reset uncontrolled inputs
  const [source, setSource] = useState<"file" | "drive">(defaults.driveUrl ? "drive" : "file");
  const [protectedOn, setProtectedOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Note | null>(null);
  const [semesters] = useState(semesterOptions);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && !submitting) onClose();
  });
  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const file = e.clipboardData?.files?.[0];
    if (!file || submitting || created) return;
    e.preventDefault();
    setSource("file");
    if (!startUpload(file)) prefillTitle(file);
  });

  // Esc to close, body scroll lock, paste-a-file support.
  useEffect(() => {
    const keyListener = (e: KeyboardEvent) => onKey(e);
    const pasteListener = (e: ClipboardEvent) => onPaste(e);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", keyListener);
    window.addEventListener("paste", pasteListener);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", keyListener);
      window.removeEventListener("paste", pasteListener);
    };
  }, []);

  // A file dropped on the page before this dialog opened: use its name as the title.
  useEffect(() => {
    const s = getUploadState();
    if (s.status !== "idle") prefillTitle(s.file);
    else titleRef.current?.focus();
  }, []);

  function prefillTitle(file: File) {
    const el = titleRef.current;
    if (el && !el.value.trim()) el.value = titleFromFileName(file.name);
  }

  function saveDraft() {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const draft: Record<string, string> = {};
    TEXT_FIELDS.forEach((k) => {
      const v = data.get(k);
      if (typeof v === "string" && v) draft[k] = v;
    });
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* quota / private mode */ }
  }

  // Files dropped anywhere on the dialog (not just the zone) are accepted too.
  const onDialogDrop = (e: DragEvent) => {
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || submitting) return;
    setSource("file");
    if (!startUpload(file)) prefillTitle(file);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();

    const driveUrl = get("driveUrl");
    if (source === "file") {
      const s = getUploadState();
      if (s.status === "idle") return setError("Please add a PDF or text file — drag it in, browse, or paste it.");
      if (s.status === "error") return setError(s.error);
    } else if (!isValidDriveLink(driveUrl)) {
      return setError("Please paste a valid Google Drive link (https://drive.google.com/…).");
    }
    const password = String(data.get("password") ?? "");
    if (protectedOn) {
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (password !== String(data.get("confirmPassword") ?? "")) return setError("Passwords do not match.");
    }

    const fields: Record<string, string> = {
      title: get("title"), author: get("author"), department: get("department"),
      semester: get("semester"), courseCode: get("courseCode").toUpperCase(),
      courseTitle: get("courseTitle"), tags: get("tags"), content: String(data.get("content") ?? ""),
    };
    if (protectedOn) fields.password = password;

    setSubmitting(true);
    try {
      const note = await submitNote(fields, source, driveUrl);
      try {
        sessionStorage.removeItem(DRAFT_KEY);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(Object.fromEntries(PROFILE_FIELDS.map((k) => [k, fields[k]]))));
      } catch { /* ignore */ }
      setCreated(note);
      onSuccess?.(note);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (submitting) return;
    onClose();
  };

  const startAnother = () => {
    setCreated(null);
    setProtectedOn(false);
    setSource("file");
    setError(null);
    setDefaults(loadDefaults()); // draft was cleared; keeps the remembered author/department
    setFormKey((k) => k + 1);
  };

  const d = defaults;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#17150f]/55 p-0 backdrop-blur-[2px] animate-in fade-in duration-150 sm:items-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDialogDrop}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-note-heading"
        className="max-h-[94vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-3xl border border-[#e3dccb] bg-[#fafaf7] text-[#17150f] shadow-2xl animate-in slide-in-from-bottom-4 duration-200 sm:rounded-3xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#e3dccb] bg-[#fafaf7]/95 px-6 py-4 backdrop-blur">
          <div>
            <h2 id="upload-note-heading" className="font-display text-xl font-medium">Upload a note</h2>
            <p className="text-sm text-[#6f6a5e]">Drop a PDF / text file, or share a Google Drive link.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" disabled={submitting}
            className="rounded-lg p-1.5 text-[#6f6a5e] transition hover:bg-[#f3e5c3] hover:text-[#17150f] disabled:opacity-50">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {created ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="mb-4 grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
              <CheckCircle2 className="size-9" aria-hidden />
            </div>
            <h3 className="font-display text-2xl font-medium">Your note is live!</h3>
            <p className="mt-2 max-w-sm text-sm text-[#6f6a5e]">
              <span className="font-semibold text-[#17150f]">{created.title}</span> was published
              {created.isProtected ? " with password protection" : ""}. Thanks for helping your classmates.
            </p>
            <div className="mt-8 flex gap-2">
              <Button type="button" variant="outline" onClick={startAnother} className="h-10 rounded-xl px-5">Upload another</Button>
              <Button type="button" onClick={onClose} className="h-10 rounded-xl bg-[#17150f] px-5 text-[#fafaf7] hover:bg-[#2b2820]">Done</Button>
            </div>
          </div>
        ) : (
          <form key={formKey} ref={formRef} onSubmit={handleSubmit} onChange={saveDraft} className="space-y-5 px-6 py-5">
            {/* 1 — the file first: upload starts immediately while the rest is filled in */}
            <fieldset className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-sm font-medium">File *</legend>
                <div className="inline-flex rounded-xl border border-[#e3dccb] bg-white p-0.5" role="tablist" aria-label="File source">
                  {(["file", "drive"] as const).map((s) => (
                    <button
                      key={s} type="button" role="tab" aria-selected={source === s} disabled={submitting}
                      onClick={() => { setSource(s); setError(null); }}
                      className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition ${
                        source === s ? "bg-[#17150f] text-[#fafaf7]" : "text-[#3d392f] hover:bg-[#f3e5c3]"
                      }`}
                    >
                      {s === "file" ? <Upload className="size-3.5" aria-hidden /> : <Link2 className="size-3.5" aria-hidden />}
                      {s === "file" ? "Device" : "Drive link"}
                    </button>
                  ))}
                </div>
              </div>
              {source === "file" ? (
                <DragDropZone disabled={submitting} onFileAccepted={prefillTitle} />
              ) : (
                <div>
                  <label htmlFor="note-drive" className="sr-only">Google Drive link</label>
                  <input id="note-drive" name="driveUrl" type="url" defaultValue={d.driveUrl} required
                    placeholder="https://drive.google.com/file/d/…/view" className={inputClass} disabled={submitting} />
                  <p className="mt-1 text-xs text-[#6f6a5e]">Make sure the file is shared as “Anyone with the link”.</p>
                </div>
              )}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="note-title" className={labelClass}>Title *</label>
                <input ref={titleRef} id="note-title" name="title" required maxLength={200} defaultValue={d.title}
                  placeholder="e.g. Compiler Design — Lexical Analysis" className={inputClass} disabled={submitting} />
              </div>
              <div>
                <label htmlFor="note-course-code" className={labelClass}>Course code *</label>
                <input id="note-course-code" name="courseCode" required maxLength={50} defaultValue={d.courseCode}
                  placeholder="e.g. CSE 4211" className={`${inputClass} uppercase placeholder:normal-case`} disabled={submitting} />
              </div>
              <div>
                <label htmlFor="note-course-title" className={labelClass}>Course title *</label>
                <input id="note-course-title" name="courseTitle" required maxLength={200} defaultValue={d.courseTitle}
                  placeholder="e.g. Compiler Design" className={inputClass} disabled={submitting} />
              </div>
              <div>
                <label htmlFor="note-department" className={labelClass}>Department *</label>
                <input id="note-department" name="department" required maxLength={100} list="note-departments" defaultValue={d.department}
                  placeholder="e.g. CSE" className={inputClass} disabled={submitting} />
                <datalist id="note-departments">{DEPARTMENTS.map((x) => <option key={x} value={x} />)}</datalist>
              </div>
              <div>
                <label htmlFor="note-semester" className={labelClass}>Semester *</label>
                <input id="note-semester" name="semester" required maxLength={100} list="note-semesters" defaultValue={d.semester}
                  placeholder="e.g. Fall 2026-27" className={inputClass} disabled={submitting} />
                <datalist id="note-semesters">{semesters.map((x) => <option key={x} value={x} />)}</datalist>
              </div>
              <div>
                <label htmlFor="note-author" className={labelClass}>Author *</label>
                <input id="note-author" name="author" required maxLength={100} defaultValue={d.author} autoComplete="name"
                  placeholder="Your name" className={inputClass} disabled={submitting} />
              </div>
              <div>
                <label htmlFor="note-tags" className={labelClass}>Tags <span className="font-normal text-[#6f6a5e]">(comma-separated)</span></label>
                <input id="note-tags" name="tags" maxLength={500} defaultValue={d.tags}
                  placeholder="compiler, nfa, quiz" className={inputClass} disabled={submitting} />
              </div>
            </div>

            <SummaryField defaultValue={d.content ?? ""} disabled={submitting} />

            <PasswordToggleForm enabled={protectedOn} onEnabledChange={setProtectedOn} disabled={submitting} />

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-2 border-t border-[#e3dccb] bg-[#fafaf7]/95 px-6 py-4 backdrop-blur">
              <p className="hidden text-xs text-[#6f6a5e] sm:block">Draft is saved automatically.</p>
              <div className="ml-auto flex gap-2">
                <Button type="button" variant="outline" onClick={() => { clearUpload(); try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } onClose(); }}
                  disabled={submitting} className="h-10 rounded-xl px-4">Discard</Button>
                <SubmitButton submitting={submitting} source={source} />
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
