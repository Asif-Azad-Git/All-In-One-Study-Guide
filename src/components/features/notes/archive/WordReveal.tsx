"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Word-by-word blur-to-clear reveal, as in the Framer hero text effect. */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((word, i) => (
        <motion.span key={`${word}-${i}`} aria-hidden="true" className="inline-block will-change-transform"
          initial={{ opacity: 0, y: 19, filter: "blur(5px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", duration: 0.45, bounce: 0.07, delay: i * 0.07 }}>
          {word}{i < text.split(" ").length - 1 ? "\u00A0" : ""}
        </motion.span>
      ))}
    </span>
  );
}
