import { GraduationCap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-zinc-950/60 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-zinc-400 sm:flex-row sm:px-6">
        <span className="flex items-center gap-2">
          <GraduationCap className="size-4" /> All-in-One University Study Guide
        </span>
        <span>Phase 1 · Note Sharing Platform</span>
      </div>
    </footer>
  );
}
