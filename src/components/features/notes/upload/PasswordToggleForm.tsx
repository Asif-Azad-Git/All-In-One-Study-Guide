"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

interface PasswordToggleFormProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  disabled?: boolean;
}

const fieldClass =
  "w-full rounded-xl border border-[#e3dccb] bg-white px-3 py-2.5 text-sm text-[#17150f] outline-none transition placeholder:text-[#a8a194] focus:border-[#d9a441] focus:ring-2 focus:ring-[#d9a441]/25 disabled:opacity-60";

/**
 * Optional password protection. Inputs are uncontrolled (`name="password"` /
 * `name="confirmPassword"`) so typing never re-renders the whole form; the
 * modal reads them from FormData on submit.
 */
export function PasswordToggleForm({ enabled, onEnabledChange, disabled }: PasswordToggleFormProps) {
  const [show, setShow] = useState(false);

  return (
    <div className={`rounded-2xl border p-4 transition-colors ${enabled ? "border-[#d9a441]/60 bg-[#fffaf0]" : "border-[#e3dccb] bg-white/60"}`}>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="protect-toggle" className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17150f]">
          <Lock className="size-4 text-[#9a741f]" aria-hidden />
          Password protection
          <span className="font-normal text-[#6f6a5e]">(optional)</span>
        </label>
        <button
          id="protect-toggle"
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={disabled}
          onClick={() => onEnabledChange(!enabled)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9a441] focus-visible:ring-offset-2 ${
            enabled ? "bg-[#17150f]" : "bg-[#d8ceb6]"
          } disabled:opacity-50`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full shadow-sm transition-all duration-200 ${
              enabled ? "left-[22px] bg-[#d9a441]" : "left-0.5 bg-white"
            }`}
          />
          <span className="sr-only">Toggle password protection</span>
        </button>
      </div>

      {enabled && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="note-password" className="mb-1 block text-xs font-medium text-[#6f6a5e]">
              Password (min. 6 characters)
            </label>
            <div className="relative">
              <input
                id="note-password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                maxLength={200}
                required
                disabled={disabled}
                className={`${fieldClass} pr-10`}
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => setShow((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#6f6a5e] hover:text-[#17150f]"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="note-password-confirm" className="mb-1 block text-xs font-medium text-[#6f6a5e]">
              Confirm password
            </label>
            <input
              id="note-password-confirm"
              name="confirmPassword"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              required
              disabled={disabled}
              className={fieldClass}
            />
          </div>
          <p className="text-xs text-[#6f6a5e] sm:col-span-2">
            Hashed on the server before it is stored — never saved in plain text.
          </p>
        </div>
      )}
    </div>
  );
}
