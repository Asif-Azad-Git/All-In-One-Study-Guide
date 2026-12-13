"use client";

import { motion } from "framer-motion";
import { riseIn } from "@/lib/archive/motion";

export function HeroKicker() {
  return (
    <motion.div variants={riseIn} custom={0} initial="hidden" animate="visible"
      className="flex items-center justify-center gap-4" aria-label="AIUB CSE Notes Archive">
      <span className="hidden h-px w-24 bg-[#d8d0bd] sm:block" />
      <p className="whitespace-nowrap font-mono text-[9px] font-bold tracking-[0.16em] text-[#17150f] sm:text-[11px] sm:tracking-[0.28em]">
        <span className="text-[#d9a441]">✦</span>&nbsp;AIUB&nbsp;•&nbsp;CSE&nbsp;•&nbsp;NOTES ARCHIVE&nbsp;<span className="text-[#d9a441]">✦</span>
      </p>
      <span className="hidden h-px w-24 bg-[#d8d0bd] sm:block" />
    </motion.div>
  );
}
