"use client";

import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { archiveTap } from "@/lib/archive/motion";

export function BackToTop() {
  return (
    <motion.button type="button" aria-label="Back to top"
      whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }} transition={archiveTap}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-6 right-6 z-40 flex size-12 items-center justify-center rounded-full border border-[#e3dccb] bg-[#fffdf6] text-[#17150f] shadow-[0_12px_30px_rgba(23,21,15,0.14)]">
      <ArrowUp className="size-5" />
    </motion.button>
  );
}
