"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";
import { OPEN_UPLOAD_EVENT } from "@/components/layout/Navbar";
import { archiveSpring, archiveTap } from "@/lib/archive/motion";

export function UploadCta() {
  return (
    <Reveal delay={0.08} className="h-full">
      <motion.section id="upload" whileHover={{ y: -4 }} transition={archiveSpring}
        className="flex h-full flex-col items-center justify-center rounded-[24px] border border-[#e8d9b8] bg-[#f3e5c3] p-8 text-center shadow-[0_10px_30px_rgba(23,21,15,0.05)] sm:p-10">
        <h2 className="font-display text-4xl font-medium tracking-[-0.01em] text-[#17150f] sm:text-5xl">Contribute your notes</h2>
        <p className="mt-4 max-w-[420px] leading-relaxed text-[#3d392f]">
          Share your study notes, help peers, and build the archive together.
        </p>
        <motion.button type="button" whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={archiveTap}
          onClick={() => window.dispatchEvent(new Event(OPEN_UPLOAD_EVENT))}
          className="group mt-8 inline-flex items-center gap-3 rounded-2xl bg-[#17150f] px-8 py-4 font-mono text-xs font-bold tracking-[0.14em] text-[#fafaf7]">
          UPLOAD NOTES <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </motion.button>
      </motion.section>
    </Reveal>
  );
}
