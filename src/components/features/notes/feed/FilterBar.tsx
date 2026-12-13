"use client";

import { motion } from "framer-motion";
import { ArrowDown, SlidersHorizontal } from "lucide-react";
import { archiveTap } from "@/lib/archive/motion";

export const archiveCategories = ["ALL", "COMPUTER SCIENCE", "ENGINEERING", "MATHEMATICS", "RECENT", "POPULAR"] as const;
export type ArchiveCategory = (typeof archiveCategories)[number];

export function FilterBar({ category, onCategoryChange, sortLabel, onToggleSort, resultCount }: {
  category: ArchiveCategory; onCategoryChange: (c: ArchiveCategory) => void;
  sortLabel: string; onToggleSort: () => void; resultCount: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
      <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#17150f]">
        <SlidersHorizontal className="size-4" /> FILTERS:
      </span>
      {archiveCategories.map((item) => {
        const active = category === item;
        return (
          <motion.button key={item} type="button" aria-pressed={active}
            onClick={() => onCategoryChange(item)} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} transition={archiveTap}
            className={active
              ? "rounded-full bg-[#d9a441] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.08em] text-[#17150f]"
              : "rounded-full border border-[#e3dccb] bg-[#fffdf6] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.08em] text-[#17150f] hover:border-[#d9a441]"}>
            {item}
          </motion.button>
        );
      })}
      <button type="button" onClick={onToggleSort}
        className="ml-auto inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.12em] text-[#17150f]">
        SORT: {sortLabel} <ArrowDown className="size-3.5" />
      </button>
      <span className="sr-only" aria-live="polite">{resultCount} notes found</span>
    </div>
  );
}
