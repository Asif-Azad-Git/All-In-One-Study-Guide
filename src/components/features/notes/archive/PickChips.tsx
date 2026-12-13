"use client";

import { motion } from "framer-motion";
import { archiveTap } from "@/lib/archive/motion";

const picks = ["DEPT: CSE", "DEPT: EEE", "DEPT: BBA", "DEPT: MATH", "COURSE: CSE 4211", "COURSE: CSE 3102", "COURSE: EEE 2205"];

export function PickChips({ active, onPick }: { active: string; onPick: (pick: string) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5" aria-label="Department and course picks">
      {picks.map((pick) => {
        const selected = active === pick;
        return (
          <motion.button key={pick} type="button" aria-pressed={selected} onClick={() => onPick(pick)}
            whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} transition={archiveTap}
            className={selected
              ? "rounded-full bg-[#d9a441] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.08em] text-[#17150f]"
              : "rounded-full border border-[#e3dccb] bg-[#fffdf6] px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.08em] text-[#17150f] hover:border-[#d9a441]"}>
            {pick}
          </motion.button>
        );
      })}
    </div>
  );
}
