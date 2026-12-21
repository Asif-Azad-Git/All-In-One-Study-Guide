"use client";

import { startTransition, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Upload } from "lucide-react";
import { PreloaderIntro } from "@/components/features/home/PreloaderIntro";
import { GlassCursor } from "@/components/features/home/GlassCursor";
import { GlobalFileDrop } from "@/components/features/notes/upload/GlobalFileDrop";

// The upload dialog is not on screen at first paint, so its code is split out
// and fetched in the background (idle / hover) — the first load stays lean.
const loadUploadModal = () => import("@/components/features/notes/upload/UploadNoteModal");
const UploadNoteModal = dynamic(() => loadUploadModal().then((m) => m.UploadNoteModal));

/**
 * HomepageAsif: clean blank canvas after the preloader.
 * Only the Upload option remains; new sections/animations build from here.
 * Drop a file anywhere on the page to start uploading instantly.
 */
export default function Home() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const openUpload = () => startTransition(() => setUploadOpen(true));

  // Warm the dialog chunk once the browser is idle so opening it is instant.
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => void loadUploadModal());
    else setTimeout(() => void loadUploadModal(), 2000);
  }, []);

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      <PreloaderIntro />
      <GlassCursor />
      <GlobalFileDrop disabled={uploadOpen} onDrop={openUpload} />

      <header className="flex items-center justify-end px-6 py-5 sm:px-10">
        <button
          type="button"
          onClick={openUpload}
          onPointerEnter={() => void loadUploadModal()}
          onFocus={() => void loadUploadModal()}
          title="Upload a note — or drop a file anywhere on the page"
          className="inline-flex items-center gap-2 rounded-full border border-[#17150f]/15 bg-white/70 px-4 py-2 text-sm font-semibold text-[#17150f] shadow-sm backdrop-blur transition hover:bg-white"
        >
          <Upload className="size-4" />
          Upload
        </button>
      </header>

      {uploadOpen && <UploadNoteModal open onClose={() => setUploadOpen(false)} />}
    </div>
  );
}
