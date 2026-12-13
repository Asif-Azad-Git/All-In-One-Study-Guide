"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Menu } from "lucide-react";
import { BrandMark } from "@/components/features/notes/archive/BrandMark";
import { MobileNavDrawer, type NavLink } from "@/components/features/notes/archive/MobileNavDrawer";
import { archiveSpring, archiveTap } from "@/lib/archive/motion";

/** Dispatched by Upload actions; the feed mounts UploadNoteModal. */
export const OPEN_UPLOAD_EVENT = "open-upload-note";

const links: NavLink[] = [
  { label: "BROWSE", href: "#notes" },
  { label: "DEPARTMENTS", href: "#departments" },
  { label: "UPLOAD", href: "#upload" },
  { label: "ABOUT", href: "#about" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const openUpload = () => window.dispatchEvent(new Event(OPEN_UPLOAD_EVENT));
  return (
    <>
      <motion.header initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={archiveSpring}
        className="sticky top-0 z-40 border-b border-[#e3dccb] bg-[#fafaf7]/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-[76px] max-w-[1200px] items-center gap-4 px-4 sm:px-6 lg:px-10" aria-label="Main">
          <Link href="/" aria-label="All-in-One Study Guide home"><BrandMark /></Link>
          <div className="mx-auto hidden items-center gap-8 lg:flex">
            {links.map((link) => link.label === "UPLOAD" ? (
              <button key={link.label} type="button" onClick={openUpload}
                className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#17150f] transition hover:text-[#9a741f]">{link.label}</button>
            ) : (
              <a key={link.label} href={link.href}
                className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#17150f] transition hover:text-[#9a741f]">{link.label}</a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3 lg:ml-0">
            <a href="#notes" className="hidden font-mono text-[11px] font-bold tracking-[0.14em] sm:inline">SIGN IN</a>
            <motion.a href="#notes" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} transition={archiveTap}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-4 py-3 font-mono text-[11px] font-bold tracking-[0.12em] text-[#17150f] shadow-sm sm:px-5">
              GET STARTED <ArrowUpRight className="size-3.5" />
            </motion.a>
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu"
              className="rounded-lg p-2 text-[#17150f] lg:hidden"><Menu className="size-6" /></button>
          </div>
        </nav>
      </motion.header>
      <MobileNavDrawer open={open} links={links} onClose={() => setOpen(false)} onUpload={openUpload} />
    </>
  );
}
