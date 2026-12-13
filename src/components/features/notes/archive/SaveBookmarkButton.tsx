"use client";

import { motion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { archiveTap } from "@/lib/archive/motion";

export function SaveBookmarkButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  return (
    <motion.button type="button" aria-pressed={saved}
      aria-label={saved ? "Remove saved note" : "Save note"}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      whileHover={{ y: -2, scale: 1.04 }} whileTap={{ scale: 0.94 }} transition={archiveTap}
      className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.12em] text-[#17150f]">
      <Bookmark className="size-4" fill={saved ? "#d9a441" : "none"} color={saved ? "#9a741f" : "currentColor"} />
      {saved ? "SAVED" : "SAVE"}
    </motion.button>
  );
}
