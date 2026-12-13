"use client";

import { motion, useReducedMotion } from "framer-motion";

export function WashiTape({ index = 0 }: { index?: number }) {
  const reduce = useReducedMotion();
  const rotate = index % 2 === 0 ? -4 : 3;
  return (
    <motion.span aria-hidden="true"
      animate={reduce ? undefined : { rotate: [rotate, rotate + 1.2, rotate], y: [0, -1, 0] }}
      transition={{ duration: 0.6, repeat: Infinity, repeatType: "mirror", repeatDelay: 3 + index * 0.4 }}
      className="pointer-events-none absolute -top-3.5 left-1/2 z-10 h-7 w-28 -translate-x-1/2 rounded-[2px] bg-[#e8cf9f]/80 shadow-[inset_0_0_0_1px_rgba(154,116,31,0.18)] backdrop-blur-[1px]"
      style={{ clipPath: "polygon(2% 12%, 98% 0%, 100% 88%, 0% 100%)" }} />
  );
}
