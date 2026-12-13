"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GraduationCap, Search, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OPEN_GLOBAL_SEARCH_EVENT } from "./GlobalSearch";

const links = [{ label: "Notes", href: "/#notes" }];

/** Dispatched by the Navbar Upload button; the feed mounts UploadNoteModal. */
export const OPEN_UPLOAD_EVENT = "open-upload-note";

export function Navbar() {
  return (
    <motion.header
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="sticky top-0 z-40 border-b border-white/10 bg-zinc-950/60 backdrop-blur-xl"
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <GraduationCap className="size-5" />
          </span>
          <span className="hidden sm:inline">Study Guide</span>
        </Link>

        <div className="ml-2 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new Event(OPEN_GLOBAL_SEARCH_EVENT))
            }
            className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-400 transition hover:bg-white/10 hover:text-zinc-200"
          >
            <Search className="size-4" />
            <span className="hidden lg:inline">Search notes…</span>
            <kbd className="hidden rounded border border-white/10 px-1.5 py-0.5 text-[10px] lg:inline">
              Ctrl K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_UPLOAD_EVENT))}
            className={buttonVariants({ size: "sm", className: "hidden sm:inline-flex" })}
          >
            <Upload className="size-4" /> Upload
          </button>
        </div>
      </nav>
    </motion.header>
  );
}
