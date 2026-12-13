"use client";

import { motion } from "framer-motion";
import { riseIn } from "@/lib/archive/motion";

export function HeroKicker() {
  return (
    <motion.div variants={riseIn} custom={0} initial="hidden" animate="visible"
      className="flex items-center justify-center gap-4" aria-label="AIUB CSE Notes Archive">
      <span className="hidden h-px w-24 bg-[#d8d0bd] sm:block" />
      <p className="font-mono text-[11px] font-bold tracking-[0.28em] text-[#17150f]">
        <span className="text-[#d9a441]">✦</span>&nbsp;&nbsp;AIUB&nbsp;&nbsp;•&nbsp;&nbsp;CSE&nbsp;&nbsp;•&nbsp;&nbsp;NOTES ARCHIVE&nbsp;&nbsp;<span className="text-[#d9a441]">✦</span>
      </p>
      <span className="hidden h-px w-24 bg-[#d8d0bd] sm:block" />
    </motion.div>
  );
}
