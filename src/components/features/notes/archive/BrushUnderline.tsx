"use client";

import { motion, useReducedMotion } from "framer-motion";

export function BrushUnderline() {
  const reduce = useReducedMotion();
  return (
    <svg aria-hidden="true" viewBox="0 0 320 22" className="mx-auto -mt-2 h-4 w-[min(46vw,320px)] sm:-mt-4 sm:h-5" fill="none">
      <motion.path d="M6 15 C 80 6, 190 4, 314 10" stroke="#d9a441" strokeWidth="7" strokeLinecap="round" opacity="0.85"
        initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, delay: 0.45, ease: "easeOut" }} />
      <motion.path d="M38 19 C 120 12, 220 11, 292 15" stroke="#d9a441" strokeWidth="3" strokeLinecap="round" opacity="0.55"
        initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 0.58, ease: "easeOut" }} />
    </svg>
  );
}
