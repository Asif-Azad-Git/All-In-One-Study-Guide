"use client";

import { motion } from "framer-motion";
import { HeroKicker } from "./HeroKicker";
import { MagnifyText } from "@/components/features/home/MagnifyText";
import { BrushUnderline } from "./BrushUnderline";
import { HeroSearch } from "./HeroSearch";
import { PickChips } from "./PickChips";
import { riseIn } from "@/lib/archive/motion";

export function ArchiveHero({ query, onQueryChange, activePick, onPick }: {
  query: string; onQueryChange: (v: string) => void; activePick: string; onPick: (p: string) => void;
}) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-14 pt-14 text-center sm:px-6 sm:pt-20 lg:px-10">
      <HeroKicker />
      <h1 className="mt-8 font-display text-[54px] font-medium leading-[0.98] tracking-[-0.02em] text-[#17150f] sm:text-[84px] lg:text-[112px]">
        <MagnifyText text="ALL NOTES." className="block" />
        <MagnifyText text="ONE PLACE." className="block" />
      </h1>
      <BrushUnderline />
      <motion.p variants={riseIn} custom={0.25} initial="hidden" animate="visible"
        className="mx-auto mt-6 max-w-[560px] text-[17px] leading-relaxed text-[#3d392f] sm:text-lg">
        Student-curated notes. Organized by department &amp; course. Find, share, and study smarter — all in one place.
      </motion.p>
      <motion.div variants={riseIn} custom={0.35} initial="hidden" animate="visible" className="mt-9">
        <HeroSearch query={query} onQueryChange={onQueryChange} />
      </motion.div>
      <motion.div variants={riseIn} custom={0.45} initial="hidden" animate="visible" className="mt-6">
        <PickChips active={activePick} onPick={onPick} />
      </motion.div>
    </section>
  );
}
