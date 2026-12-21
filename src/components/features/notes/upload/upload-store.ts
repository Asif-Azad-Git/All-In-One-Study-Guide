"use client";

import { useSyncExternalStore } from "react";
import type { Note } from "@/types/note";
import { validateFileMeta } from "@/lib/notes/file-rules";

/**
 * Tiny external store for the note-file upload.
 *
 * Why a store and not component state:
 *  - The upload starts the moment a file is dropped — even from the global
 *    page drop overlay, before the modal's code has loaded.
 *  - Progress ticks re-render only the components that subscribe (the drop
 *    zone + submit button), not the whole form.
 *
 * Fast path: ask /api/notes/upload-url for a signed URL, then PUT the file
 * straight to Supabase Storage with XHR (real progress). The form submit then
 * only sends a few hundred bytes of JSON. If the direct upload is blocked
 * (CORS / network / storage hiccup) we fall back to the classic multipart
 * POST through our own API on submit.
 */

export type UploadState =
  | { status: "idle"; error?: string }
  | { status: "uploading"; file: File; loaded: number; total: number; bytesPerSec: number }
  | { status: "ready"; file: File; ticket: string }
  /** Direct upload unavailable — the file is sent with the form on submit. */
  | { status: "local"; file: File }
  | { status: "error"; file: File; error: string };

const IDLE: UploadState = { status: "idle" };
let state: UploadState = IDLE;
const listeners = new Set<() => void>();

let seq = 0; // invalidates callbacks from a replaced/cancelled upload
let xhr: XMLHttpRequest | null = null;
let ticketToCleanUp: string | null = null;

function set(next: UploadState) {
  state = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function getUploadState(): UploadState {
  return state;
}
export function useUploadState(): UploadState {
  return useSyncExternalStore(subscribe, getUploadState, () => IDLE);
}

function cleanupTicket() {
  const ticket = ticketToCleanUp;
  ticketToCleanUp = null;
  if (!ticket) return;
  // Fire-and-forget; keepalive lets it finish even if the tab closes.
  fetch("/api/notes/upload-url", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticket }),
    keepalive: true,
  }).catch(() => {});
}

function abortInFlight() {
  seq++;
  if (xhr) {
    xhr.abort();
    xhr = null;
  }
}

/** Validate and immediately start uploading. Returns the validation error, if any. */
export function startUpload(file: File): string | null {
  const err = validateFileMeta(file);
  if (err) {
    // Keep a previously accepted file; just surface the error.
    if (state.status === "idle") set({ status: "idle", error: err });
    return err;
  }
  abortInFlight();
  cleanupTicket();
  void run(file, seq);
  return null;
}

async function run(file: File, id: number) {
  const started = performance.now();
  set({ status: "uploading", file, loaded: 0, total: file.size, bytesPerSec: 0 });

  let target: { uploadUrl: string; contentType: string; ticket: string };
  try {
    const res = await fetch("/api/notes/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, fileSize: file.size, fileType: file.type }),
    });
    const data = await res.json().catch(() => ({}));
    if (id !== seq) return;
    if (res.status === 400 || res.status === 429) {
      return set({ status: "error", file, error: data?.error ?? "Upload rejected." });
    }
    if (!res.ok || !data?.uploadUrl) return set({ status: "local", file });
    target = data;
  } catch {
    if (id === seq) set({ status: "local", file });
    return;
  }

  const result = await new Promise<"ok" | "fallback" | { error: string } | "aborted">((resolve) => {
    const req = new XMLHttpRequest();
    xhr = req;
    req.open("PUT", target.uploadUrl);
    req.setRequestHeader("Content-Type", target.contentType);
    req.setRequestHeader("x-upsert", "false");
    req.setRequestHeader("cache-control", "max-age=3600");
    let lastPaint = 0;
    req.upload.onprogress = (e) => {
      if (id !== seq || !e.lengthComputable) return;
      const now = performance.now();
      if (now - lastPaint < 60 && e.loaded < e.total) return; // ~16 updates/s is plenty
      lastPaint = now;
      const secs = Math.max((now - started) / 1000, 0.001);
      set({ status: "uploading", file, loaded: e.loaded, total: e.total, bytesPerSec: e.loaded / secs });
    };
    req.onload = () => {
      if (req.status >= 200 && req.status < 300) return resolve("ok");
      if (req.status === 413) return resolve({ error: "File exceeds 10 MB." });
      if (req.status === 400 || req.status === 415) {
        let msg = "Storage rejected this file.";
        try { msg = JSON.parse(req.responseText)?.message ?? msg; } catch { /* ignore */ }
        return resolve({ error: msg });
      }
      resolve("fallback");
    };
    req.onerror = () => resolve("fallback");
    req.onabort = () => resolve("aborted");
    req.send(file);
  });

  if (id !== seq || result === "aborted") return;
  xhr = null;
  if (result === "ok") {
    ticketToCleanUp = target.ticket;
    set({ status: "ready", file, ticket: target.ticket });
  } else if (result === "fallback") {
    set({ status: "local", file });
  } else {
    set({ status: "error", file, error: result.error });
  }
}

/** Remove the current file (and delete it from storage if it was uploaded). */
export function clearUpload() {
  abortInFlight();
  cleanupTicket();
  set(IDLE);
}

export function retryUpload() {
  if (state.status === "error" || state.status === "local") startUpload(state.file);
}

function waitWhileUploading(): Promise<UploadState> {
  if (state.status !== "uploading") return Promise.resolve(state);
  return new Promise((resolve) => {
    const off = subscribe(() => {
      if (state.status !== "uploading") {
        off();
        resolve(state);
      }
    });
  });
}

export type NoteFields = Record<string, string>;

async function postJson(body: Record<string, unknown>): Promise<Note> {
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? "Upload failed. Please try again.");
  return data.note as Note;
}

/** Multipart fallback through our API, with progress reported into the store. */
function postMultipart(fields: NoteFields, file: File): Promise<Note> {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  form.append("source", "file");
  form.append("file", file);
  const id = ++seq;
  const started = performance.now();
  return new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    xhr = req;
    req.open("POST", "/api/notes");
    req.responseType = "json";
    req.upload.onprogress = (e) => {
      if (id !== seq || !e.lengthComputable) return;
      const secs = Math.max((performance.now() - started) / 1000, 0.001);
      set({ status: "uploading", file, loaded: Math.min(e.loaded, file.size), total: file.size, bytesPerSec: e.loaded / secs });
    };
    req.onload = () => {
      xhr = null;
      const data = req.response ?? {};
      if (req.status >= 200 && req.status < 300 && data.note) return resolve(data.note as Note);
      if (id === seq) set({ status: "local", file });
      reject(new Error(data?.error ?? "Upload failed. Please try again."));
    };
    req.onerror = () => {
      xhr = null;
      if (id === seq) set({ status: "local", file });
      reject(new Error("Network error. Check your connection and try again."));
    };
    req.send(form);
  });
}

/**
 * Save the note. For device files this waits for the background upload to
 * finish (usually it already has) and then sends metadata only.
 */
export async function submitNote(
  fields: NoteFields,
  source: "file" | "drive",
  driveUrl?: string,
): Promise<Note> {
  if (source === "drive") return postJson({ ...fields, source: "drive", driveUrl });

  const s = await waitWhileUploading();
  if (s.status === "ready") {
    const note = await postJson({ ...fields, source: "file", uploadTicket: s.ticket });
    ticketToCleanUp = null; // the file now belongs to a saved note
    set(IDLE);
    return note;
  }
  if (s.status === "local") {
    const note = await postMultipart(fields, s.file);
    set(IDLE);
    return note;
  }
  if (s.status === "error") throw new Error(s.error);
  throw new Error("Please choose a PDF or text file, or switch to Google Drive.");
}
