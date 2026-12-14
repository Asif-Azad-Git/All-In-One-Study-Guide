"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Step 1 homepage preloader: water drop -> horizontal line split +
 * 0%->100% counter -> split/fade reveal.
 *
 * Performance: only GPU-accelerated transforms/opacity, counter + line
 * driven by requestAnimationFrame writing directly to the DOM (no React
 * re-renders per frame), and the overlay fully unmounts when done.
 * Respects prefers-reduced-motion by skipping straight to a quick fade.
 *
 * Background: /images/loading-image.jpg, falling back to .webp, then
 * .png, then an architectural SVG/gradient scene. No binary placeholder
 * is committed, so a locally-added image file stays untouched on pull.
 */

const IMAGE_CANDIDATES = [
  "/images/loading-image.jpg",
  "/images/loading-image.webp",
  "/images/loading-image.png",
];

type Phase = "drop" | "loading" | "exit" | "done";

const DROP_MS = 650;
const LOAD_MS = 1100;
const EXIT_MS = 650;

function probeImage(onFound: (src: string) => void) {
  let cancelled = false;
  const tryNext = (i: number) => {
    if (cancelled || i >= IMAGE_CANDIDATES.length) return;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) onFound(IMAGE_CANDIDATES[i]);
    };
    img.onerror = () => tryNext(i + 1);
    img.src = IMAGE_CANDIDATES[i];
  };
  tryNext(0);
  return () => {
    cancelled = true;
  };
}

function FallbackScene() {
  // Lightweight architectural nod to AIUB's circular Gol Building.
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="preloader-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c2433" />
          <stop offset="60%" stopColor="#2e3a4d" />
          <stop offset="100%" stopColor="#141a24" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#preloader-sky)" />
      <g fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2">
        <ellipse cx="400" cy="330" rx="230" ry="46" />
        <ellipse cx="400" cy="300" rx="230" ry="46" />
        <ellipse cx="400" cy="270" rx="215" ry="42" />
        <ellipse cx="400" cy="242" rx="195" ry="38" />
        <ellipse cx="400" cy="216" rx="170" ry="33" />
        <path d="M170 330 V300 M215 352 V270 M400 376 V216 M585 352 V270 M630 330 V300" />
      </g>
      <rect x="640" y="180" width="70" height="190" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.25)" />
      <rect x="90" y="220" width="55" height="150" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" />
    </svg>
  );
}

export function PreloaderIntro() {
  const [phase, setPhase] = useState<Phase>("drop");
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => probeImage(setImageSrc), []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let raf = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = () => {
      document.body.style.overflow = prevOverflow;
      setPhase("done");
    };

    if (reduced) {
      timers.push(setTimeout(() => setPhase("exit"), 120));
      timers.push(setTimeout(finish, 320));
    } else {
      timers.push(setTimeout(() => setPhase("loading"), DROP_MS));
      timers.push(
        setTimeout(() => {
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min((now - start) / LOAD_MS, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            if (lineRef.current) {
              lineRef.current.style.transform = `translate3d(-50%,0,0) scaleX(${eased})`;
            }
            if (counterRef.current) {
              counterRef.current.textContent = `${Math.round(eased * 100)}%`;
            }
            if (t < 1) {
              raf = requestAnimationFrame(tick);
            } else {
              timers.push(setTimeout(() => setPhase("exit"), 160));
              timers.push(setTimeout(finish, 160 + EXIT_MS));
            }
          };
          raf = requestAnimationFrame(tick);
        }, DROP_MS),
      );
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (phase === "done") return null;

  const exiting = phase === "exit";
  const panelBg = imageSrc
    ? {
        backgroundImage: `url(${imageSrc})`,
        backgroundSize: "100vw 100vh",
      }
    : undefined;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[100]"
      style={{ pointerEvents: exiting ? "none" : "auto" }}
    >
      <style>{`
        @keyframes preloader-drop {
          0% { transform: translate3d(-50%,-52vh,0) scale(0.7,1.25); opacity:0; }
          18% { opacity:1; }
          82% { transform: translate3d(-50%,-14px,0) scale(0.92,1.12); opacity:1; }
          100% { transform: translate3d(-50%,-6px,0) scale(1.25,0.55); opacity:0; }
        }
        @keyframes preloader-ripple {
          0% { transform: translate3d(-50%,-50%,0) scale(0.2); opacity:0.9; }
          100% { transform: translate3d(-50%,-50%,0) scale(2.6); opacity:0; }
        }
        @keyframes preloader-bg-in {
          from { transform: scale(1.06); opacity:0.4; }
          to { transform: scale(1); opacity:1; }
        }
      `}</style>

      {/* Split exit panels (top / bottom halves of the scene) */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-[#141a24] transition-transform duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
        style={{
          ...panelBg,
          backgroundPosition: "center top",
          transform: exiting ? "translate3d(0,-100%,0)" : "translate3d(0,0,0)",
        }}
      >
        {!imageSrc && (
          <div className="absolute inset-x-0 top-0 h-[100vh]">
            <FallbackScene />
          </div>
        )}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-[#141a24] transition-transform duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
        style={{
          ...panelBg,
          backgroundPosition: "center bottom",
          transform: exiting ? "translate3d(0,100%,0)" : "translate3d(0,0,0)",
        }}
      >
        {!imageSrc && (
          <div className="absolute inset-x-0 bottom-0 h-[100vh]">
            <FallbackScene />
          </div>
        )}
      </div>

      {/* Entrance zoom + vignette/glass overlay */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: exiting ? 0 : 1,
          background:
            "radial-gradient(ellipse at center, rgba(10,14,20,0.18) 0%, rgba(10,14,20,0.55) 72%, rgba(6,9,14,0.82) 100%)",
          backdropFilter: "blur(1.5px)",
          animation: "preloader-bg-in 900ms ease-out both",
        }}
      />

      {/* Water drop -> center */}
      {phase === "drop" && (
        <div
          className="absolute left-1/2 top-1/2 h-7 w-5 will-change-transform"
          style={{
            borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
            background:
              "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.95), rgba(165,205,255,0.75) 45%, rgba(90,150,230,0.9))",
            boxShadow: "0 6px 24px rgba(120,180,255,0.45)",
            animation: `preloader-drop ${DROP_MS}ms cubic-bezier(0.55,0,0.85,0.36) both`,
          }}
        />
      )}

      {/* Ripple at impact */}
      {phase === "loading" && (
        <div
          className="absolute left-1/2 top-1/2 h-10 w-10 rounded-full border border-white/70 will-change-transform"
          style={{ animation: "preloader-ripple 700ms ease-out both" }}
        />
      )}

      {/* Horizontal line split + counter */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{ opacity: exiting ? 0 : 1 }}
      >
        <div
          ref={lineRef}
          className="absolute left-1/2 top-1/2 h-[2px] w-[min(420px,72vw)] origin-center rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.65)] will-change-transform"
          style={{ transform: "translate3d(-50%,0,0) scaleX(0)" }}
        />
        <div className="absolute left-1/2 top-1/2 mt-6 -translate-x-1/2 text-center">
          <span
            ref={counterRef}
            className="text-sm font-medium tracking-[0.35em] text-white/90 tabular-nums"
          >
            0%
          </span>
          <p className="mt-2 text-[11px] uppercase tracking-[0.3em] text-white/55">
            All-in-One Study Guide
          </p>
        </div>
      </div>
    </div>
  );
}
