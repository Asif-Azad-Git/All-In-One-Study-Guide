"use client";

import { useRef } from "react";

/**
 * Per-letter magnification for hero/heading display text only.
 * Letters scale 1 -> ~1.22 by proximity to the cursor center, written
 * directly to DOM transforms (no React re-renders). Sliding across a
 * word enlarges the letter under the lens while the previous shrinks back.
 */
export function MagnifyText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  const onMove = (e: React.PointerEvent) => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const letters = root.querySelectorAll<HTMLElement>("[data-letter]");
    letters.forEach((letter) => {
      const r = letter.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const radius = Math.max(r.width * 1.6, 64);
      const t = Math.max(0, 1 - dist / radius);
      const scale = 1 + 0.22 * t * t;
      letter.style.transform = `translate3d(0,${-3 * t}px,0) scale(${scale})`;
    });
  };

  const onLeave = () => {
    ref.current
      ?.querySelectorAll<HTMLElement>("[data-letter]")
      .forEach((letter) => {
        letter.style.transform = "translate3d(0,0,0) scale(1)";
      });
  };

  return (
    <span
      ref={ref}
      data-magnify
      aria-label={text}
      className={className}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {text.split("").map((ch, i) =>
        ch === " " ? (
          <span key={i} aria-hidden>
            {"\u00A0"}
          </span>
        ) : (
          <span
            key={i}
            data-letter
            aria-hidden
            className="inline-block will-change-transform"
            style={{ transition: "transform 90ms ease-out" }}
          >
            {ch}
          </span>
        ),
      )}
    </span>
  );
}
