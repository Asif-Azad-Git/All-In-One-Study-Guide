"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { PreloaderIntro } from "@/components/features/home/PreloaderIntro";
import { GlassCursor } from "@/components/features/home/GlassCursor";
import { UploadNoteModal } from "@/components/features/notes/upload";

/**
 * HomepageAsif: clean blank canvas after the preloader.
 * Only the Upload option remains; new sections/animations build from here.
 */
export default function Home() {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      <PreloaderIntro />
      <GlassCursor />

      <header className="flex items-center justify-end px-6 py-5 sm:px-10">
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#17150f]/15 bg-white/70 px-4 py-2 text-sm font-semibold text-[#17150f] shadow-sm backdrop-blur transition hover:bg-white"
        >
          <Upload className="size-4" />
          Upload
        </button>
      </header>

      <UploadNoteModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => setUploadOpen(false)}
      />
    </div>
  );
}
