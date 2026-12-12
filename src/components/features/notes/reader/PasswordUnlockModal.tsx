"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Lock, X } from "lucide-react";
import type { Note } from "@/types/note";
import { Button } from "@/components/ui/button";

export function PasswordUnlockModal({
  note,
  onClose,
  onUnlocked,
}: {
  note: Note | null;
  onClose: () => void;
  onUnlocked: (note: Note) => void;
}) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPassword("");
    setError("");
    setShow(false);
  }, [note?.id]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!note) return null;

  function submit() {
    if (password === note.password) {
      onUnlocked(note);
    } else {
      setError("Wrong password. Try again.");
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Unlock protected note"
          className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-6"
        >
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-amber-400/20">
              <Lock className="size-5" />
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" />
            </button>
          </div>

          <h2 className="mt-4 text-lg font-semibold text-zinc-50">
            Protected note
          </h2>
          <p className="mt-1 text-sm text-zinc-400">{note.title}</p>

          <label className="mt-4 block text-sm font-medium text-zinc-300">
            Password
            <span className="relative mt-1.5 flex">
              <input
                autoFocus
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                }}
                placeholder="Enter note password"
                className="h-10 w-full rounded-lg border border-white/10 bg-zinc-950 px-3 pr-10 text-sm text-zinc-100 outline-none focus:border-white/30"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-white"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </span>
          </label>

          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

          <Button onClick={submit} className="mt-4 w-full">
            Unlock note
          </Button>
          <p className="mt-2 text-center text-xs text-zinc-500">
            Content and download stay locked until the password matches.
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
