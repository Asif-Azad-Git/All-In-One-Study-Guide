"use client";

import { motion } from "framer-motion";
import { Download, FolderOpen, Lock, Users } from "lucide-react";
import { Reveal } from "./Reveal";
import { archiveSpring } from "@/lib/archive/motion";

const benefits = [
  { icon: FolderOpen, text: "NOTES ORGANIZED BY DEPARTMENT & COURSE" },
  { icon: Users, text: "PEER-SHARED & CLEANLY FORMATTED" },
  { icon: Download, text: "DOWNLOAD OR STUDY ONLINE, FREE" },
  { icon: Lock, text: "PASSWORD-PROTECTED NOTES STAY PRIVATE" },
];

export function WhyStudentsLoveIt() {
  return (
    <Reveal className="h-full">
      <motion.section id="about" whileHover={{ y: -4 }} transition={archiveSpring}
        className="h-full rounded-[24px] border border-[#e3dccb] bg-[#fffdf6] p-8 shadow-[0_10px_30px_rgba(23,21,15,0.05)] sm:p-10">
        <h2 className="font-display text-3xl font-medium tracking-[-0.01em] text-[#17150f] sm:text-4xl">WHY STUDENTS LOVE IT</h2>
        <ul className="mt-8 space-y-5">
          {benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-4 font-mono text-[11px] font-bold leading-relaxed tracking-[0.1em] text-[#17150f]">
              <Icon className="size-5 shrink-0" /> {text}
            </li>
          ))}
        </ul>
      </motion.section>
    </Reveal>
  );
}
