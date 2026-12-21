"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { CloudUpload } from "lucide-react";
import { startUpload } from "./upload-store";

interface GlobalFileDropProps {
  /** Disable while the upload dialog is open (it handles drops itself). */
  disabled?: boolean;
  /** Called after a file is dropped anywhere on the page; upload has already started. */
  onDrop: () => void;
}

/**
 * Drop-a-file-anywhere overlay. Dragging a file over the window shows a
 * full-screen target; dropping it starts the upload right away and opens the
 * upload dialog. Also stops the browser from navigating to a dropped file.
 */
export function GlobalFileDrop({ disabled, onDrop }: GlobalFileDropProps) {
  const [visible, setVisible] = useState(false);
  const depth = useRef(0);

  const handleDrop = useEffectEvent((e: DragEvent) => {
    depth.current = 0;
    setVisible(false);
    if (disabled) return;
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    startUpload(file); // invalid files surface their error inside the dialog
    onDrop();
  });
  const handleEnter = useEffectEvent(() => {
    depth.current++;
    if (!disabled) setVisible(true);
  });

  useEffect(() => {
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types?.includes("Files");
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      handleEnter();
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault(); // required for "drop" to fire
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setVisible(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      handleDrop(e);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, []);

  if (!visible || disabled) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-[#17150f]/45 p-6 backdrop-blur-sm animate-in fade-in duration-150" aria-hidden>
      <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-dashed border-[#d9a441] bg-[#fafaf7]/95 px-8 py-14 text-center shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="mb-4 grid size-16 animate-bounce place-items-center rounded-2xl bg-[#d9a441] text-[#17150f]">
          <CloudUpload className="size-8" />
        </div>
        <p className="font-display text-2xl font-medium text-[#17150f]">Drop to upload your note</p>
        <p className="mt-2 text-sm text-[#6f6a5e]">PDF, TXT or MD · up to 10 MB</p>
      </div>
    </div>
  );
}
