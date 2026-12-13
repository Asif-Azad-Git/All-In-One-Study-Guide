"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { riseIn } from "@/lib/archive/motion";

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={riseIn} custom={delay}
      initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}>
      {children}
    </motion.div>
  );
}
