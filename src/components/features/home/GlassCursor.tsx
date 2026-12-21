"use client";

import { useEffect, useRef } from "react";

/**
 * 3D-vibe glassy cursor + round magnifier lens.
 * Desktop fine-pointer only; disabled on touch and prefers-reduced-motion.
 * rAF lerp tracking, GPU translate3d only. Morphs into a glass lens over
 * headings / [data-magnify] text; shrinks away over form fields so the
 * native text cursor stays usable.
 */
export function GlassCursor() {
  const orbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    const orb = orbRef.current;
    if (!orb) return;
    document.documentElement.classList.add("glass-cursor-active");

    let x = -100, y = -100, tx = -100, ty = -100;
    let scale = 1, targetScale = 1, opacity = 0, targetOpacity = 0;
    let raf = 0;
    let lastTarget: Element | null = null;
    let cursorHidden: boolean | null = null;

    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      targetOpacity = 1;
      const el = e.target as Element | null;
      // DOM lookups + style writes only when the hovered element changes,
      // not on every pointermove (avoids forced style recalcs).
      if (el !== lastTarget) {
        lastTarget = el;
        const field = el?.closest?.("input, textarea, select, [contenteditable]");
        const text = !field && el?.closest?.("[data-magnify], h1, h2, h3");
        const interactive = !field && !text && el?.closest?.("a, button, [role='button']");
        targetScale = field ? 0.25 : text ? 3 : interactive ? 1.7 : 1;
        const hide = !field;
        if (hide !== cursorHidden) {
          cursorHidden = hide;
          document.documentElement.style.cursor = hide ? "none" : "";
        }
      }
      start();
    };
    const onLeave = () => { targetOpacity = 0; start(); };
    const onDown = () => { targetScale *= 0.82; start(); };

    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      scale += (targetScale - scale) * 0.16;
      opacity += (targetOpacity - opacity) * 0.18;
      orb.style.transform =
        `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
      orb.style.opacity = `${opacity}`;
      // Sleep once everything has settled — no idle 60fps loop burning CPU/battery.
      const settled =
        Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1 &&
        Math.abs(targetScale - scale) < 0.001 && Math.abs(targetOpacity - opacity) < 0.001;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    start();

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("glass-cursor-active");
      document.documentElement.style.cursor = "";
    };
  }, []);

  return (
    <>
      <style>{`
        @media (hover: hover) and (pointer: fine) {
          .glass-cursor-active, .glass-cursor-active a,
          .glass-cursor-active button, .glass-cursor-active [role="button"] {
            cursor: none;
          }
        }
      `}</style>
      <div
        ref={orbRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-7 w-7 rounded-full will-change-transform [@media(hover:hover)_and_(pointer:fine)]:block"
        style={{
          opacity: 0,
          background:
            "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.35) 28%, rgba(180,210,255,0.14) 58%, rgba(120,160,230,0.10) 100%)",
          border: "1px solid rgba(255,255,255,0.75)",
          boxShadow:
            "inset 0 1px 2px rgba(255,255,255,0.9), inset 0 -6px 12px rgba(90,130,200,0.22), 0 10px 28px rgba(20,30,50,0.28)",
          backdropFilter: "blur(1.2px) saturate(1.35) brightness(1.06)",
          WebkitBackdropFilter: "blur(1.2px) saturate(1.35) brightness(1.06)",
        }}
      >
        {/* specular highlight */}
        <span className="absolute left-[18%] top-[12%] h-[34%] w-[42%] rounded-full bg-white/80 blur-[2px]" />
        {/* center dot (pointer tip) */}
        <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#17150f]/70" />
      </div>
    </>
  );
}
