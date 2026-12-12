"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

interface PasswordToggleFormProps {
  enabled: boolean;
  password: string;
  confirmPassword: string;
  onEnabledChange: (enabled: boolean) => void;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  disabled?: boolean;
}

export function PasswordToggleForm({
  enabled,
  password,
  confirmPassword,
  onEnabledChange,
  onPasswordChange,
  onConfirmChange,
  disabled,
}: PasswordToggleFormProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="protect-toggle" className="flex items-center gap-2 text-sm font-medium text-zinc-100">
          <Lock className="size-4 text-zinc-400" aria-hidden />
          Password protection
          <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <button
          id="protect-toggle"
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={disabled}
          onClick={() => onEnabledChange(!enabled)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            enabled ? "bg-zinc-50" : "bg-zinc-700"
          } disabled:opacity-50`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-zinc-950 transition-all ${
              enabled ? "left-[22px]" : "left-0.5"
            } ${enabled ? "" : "bg-zinc-300"}`}
          />
          <span className="sr-only">Toggle password protection</span>
        </button>
      </div>

      {enabled && (
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="note-password" className="mb-1 block text-xs text-zinc-400">
              Password (min. 6 characters)
            </label>
            <div className="relative">
              <input
                id="note-password"
                type={show ? "text" : "password"}
                value={password}
                autoComplete="new-password"
                disabled={disabled}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 pr-10 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => setShow((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-100"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="note-password-confirm" className="mb-1 block text-xs text-zinc-400">
              Confirm password
            </label>
            <input
              id="note-password-confirm"
              type={show ? "text" : "password"}
              value={confirmPassword}
              autoComplete="new-password"
              disabled={disabled}
              onChange={(e) => onConfirmChange(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            />
          </div>
          <p className="text-xs text-zinc-500">
            The password is hashed on the server before it is stored. It is never saved in plain text.
          </p>
        </div>
      )}
    </div>
  );
}
