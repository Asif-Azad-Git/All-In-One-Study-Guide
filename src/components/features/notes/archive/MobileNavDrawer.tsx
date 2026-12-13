"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export type NavLink = { label: string; href: string };

export function MobileNavDrawer({ open, links, onClose, onUpload }: {
  open: boolean; links: NavLink[]; onClose: () => void; onUpload: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#17150f]/40 lg:hidden" onClick={onClose}>
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", duration: 0.45, bounce: 0.12 }}
            className="absolute right-0 top-0 flex h-full w-72 flex-col bg-[#fafaf7] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()} aria-label="Mobile navigation">
            <button type="button" onClick={onClose} aria-label="Close menu"
              className="ml-auto rounded-full border border-[#e3dccb] p-2 text-[#17150f]"><X className="size-5" /></button>
            <nav className="mt-8 flex flex-col gap-2">
              {links.map((link) => link.label === "UPLOAD" ? (
                <button key={link.label} type="button" onClick={() => { onClose(); onUpload(); }}
                  className="rounded-xl px-4 py-3 text-left font-mono text-sm font-bold tracking-[0.12em] hover:bg-[#f3e5c3]">{link.label}</button>
              ) : (
                <a key={link.label} href={link.href} onClick={onClose}
                  className="rounded-xl px-4 py-3 font-mono text-sm font-bold tracking-[0.12em] hover:bg-[#f3e5c3]">{link.label}</a>
              ))}
              <a href="#notes" onClick={onClose}
                className="mt-4 rounded-xl bg-[#d9a441] px-4 py-3 text-center font-mono text-sm font-bold tracking-[0.12em] text-[#17150f]">GET STARTED</a>
            </nav>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
