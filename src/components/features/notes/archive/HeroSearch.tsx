"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { OPEN_GLOBAL_SEARCH_EVENT } from "@/components/layout/GlobalSearch";
import { archiveSpring, archiveTap } from "@/lib/archive/motion";

export function HeroSearch({ query, onQueryChange }: { query: string; onQueryChange: (v: string) => void }) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setCompact(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return (
    <motion.form role="search" whileHover={{ y: -2 }} transition={archiveSpring}
      onSubmit={(e) => { e.preventDefault(); document.getElementById("notes")?.scrollIntoView({ behavior: "smooth" }); }}
      className="mx-auto flex w-full max-w-[760px] items-center gap-2 rounded-full border border-[#e3dccb] bg-[#fffdf6] p-1.5 pl-5 shadow-[0_18px_45px_rgba(23,21,15,0.10)] focus-within:ring-2 focus-within:ring-[#d9a441]">
      <Search className="size-5 shrink-0 text-[#17150f]" />
      <input value={query} onChange={(e) => onQueryChange(e.target.value)}
        placeholder={compact ? "Search course or topic…" : "Search notes by course, topic, or professor…"}
        aria-label="Search notes by course, topic, or professor"
        className="min-w-0 flex-1 bg-transparent text-[13px] text-[#17150f] outline-none placeholder:text-[#8a8578] sm:text-[15px]" />
      <button type="button" aria-label="Open command search"
        onClick={() => window.dispatchEvent(new Event(OPEN_GLOBAL_SEARCH_EVENT))}
        className="hidden shrink-0 rounded-md border border-[#e3dccb] px-2 py-1 font-mono text-[11px] text-[#6f6a5e] sm:block">⌘ K</button>
      <motion.a href="#notes" whileTap={{ scale: 0.97 }} transition={archiveTap}
        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#17150f] px-4 py-3.5 font-mono text-[11px] font-bold tracking-[0.12em] text-[#fafaf7] sm:px-6">
        <SlidersHorizontal className="size-3.5" /> FILTERS
      </motion.a>
    </motion.form>
  );
}
