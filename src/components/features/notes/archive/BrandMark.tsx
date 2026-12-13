"use client";

import { motion, useReducedMotion } from "framer-motion";
import { BookOpen } from "lucide-react";

export function BrandMark() {
  const reduce = useReducedMotion();
  return (
    <span className="flex items-center gap-2.5">
      <motion.span aria-hidden="true"
        animate={reduce ? undefined : { rotate: [0, -3, 0], y: [0, -1.5, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, repeatType: "mirror", repeatDelay: 2.4 }}
        className="flex size-10 items-center justify-center rounded-[10px] bg-[#d9a441] text-[#17150f] shadow-[inset_0_0_0_1px_rgba(23,21,15,0.15)]">
        <BookOpen className="size-5" strokeWidth={2.2} />
      </motion.span>
      <span className="font-mono text-[11px] font-bold leading-[1.15] tracking-[0.08em] text-[#17150f]">
        ALL-IN-ONE<br />STUDY GUIDE
      </span>
    </span>
  );
}
