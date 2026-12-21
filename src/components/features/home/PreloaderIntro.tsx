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
  "/images/loading-image.jpeg",
  "/images/loading-image.webp",
  "/images/loading-image.png",
];

type Phase = "drop" | "loading" | "exit" | "done";

const SPLASH_DROPLETS = [
  { mx: 53, my: -23, ex: 92, ey: 18, size: 7, delay: 0 },
  { mx: 27, my: 14, ex: 46, ey: 78, size: 5, delay: 25 },
  { mx: 26, my: 37, ex: 45, ey: 116, size: 8, delay: 10 },
  { mx: -18, my: 15, ex: -31, ey: 80, size: 4, delay: 40 },
  { mx: -40, my: 23, ex: -70, ey: 93, size: 6, delay: 15 },
  { mx: -40, my: -25, ex: -70, ey: 16, size: 5, delay: 35 },
  { mx: -55, my: -45, ex: -95, ey: -17, size: 7, delay: 5 },
  { mx: -4, my: -53, ex: -6, ey: -30, size: 4, delay: 45 },
  { mx: 9, my: -70, ex: 16, ey: -57, size: 6, delay: 20 },
  { mx: 40, my: -33, ex: 69, ey: 2, size: 5, delay: 30 },
];


const DROP_MS = 650;
const LOAD_MS = 2500;
const EXIT_MS = 650;


type StudyItemKind = "book" | "laptop" | "pen" | "calculator";

/** Peripheral falling study items — biased to the sides/margins so the
 *  center wave, student, counter and LOADING stay uncluttered. */
const FALLING_ITEMS: {
  kind: StudyItemKind; left: string; size: number; delay: number;
  duration: number; drift: number; rotate: number; opacity: number;
  color: string; fall: string;
}[] = [
  // Left column
  { kind: "book",       left: "4%",  size: 52, delay: 0, duration: 3100, drift: 26,  rotate: -14, opacity: 1,    color: "#f59e0b", fall: "74vh" },
  { kind: "laptop",     left: "10%", size: 61, delay: 110, duration: 2990, drift: -18, rotate: 10,  opacity: 0.97, color: "#60a5fa", fall: "72vh" },
  { kind: "pen",        left: "16%", size: 46, delay: 258, duration: 2842, drift: 14,  rotate: 22,  opacity: 0.98, color: "#f87171", fall: "70vh" },
  { kind: "calculator", left: "7%",  size: 44, delay: 406, duration: 2694, drift: 20,  rotate: -10, opacity: 0.96, color: "#34d399", fall: "73vh" },
  { kind: "book",       left: "20%", size: 41, delay: 553, duration: 2547, drift: -12, rotate: 16,  opacity: 0.95, color: "#a78bfa", fall: "69vh" },
  { kind: "pen",        left: "13%", size: 39, delay: 701, duration: 2399, drift: 18,  rotate: -18, opacity: 0.96, color: "#fbbf24", fall: "71vh" },
  { kind: "laptop",     left: "23%", size: 44, delay: 848, duration: 2252, drift: -14, rotate: 12,  opacity: 0.95, color: "#38bdf8", fall: "68vh" },
  // Center lane — descend to just above the wave/student, arriving as
  // loading hits 100% and the reveal triggers (never overlapping them).
  { kind: "book",       left: "36%", size: 49, delay: 69, duration: 3031, drift: 10,  rotate: -12, opacity: 1,    color: "#f59e0b", fall: "33vh" },
  { kind: "calculator", left: "44%", size: 42, delay: 276, duration: 2824, drift: -8,  rotate: 10,  opacity: 0.98, color: "#34d399", fall: "31vh" },
  { kind: "laptop",     left: "52%", size: 55, delay: 482, duration: 2618, drift: 12,  rotate: -10, opacity: 0.99, color: "#60a5fa", fall: "34vh" },
  { kind: "pen",        left: "59%", size: 44, delay: 689, duration: 2411, drift: -10, rotate: 18,  opacity: 0.97, color: "#f87171", fall: "32vh" },
  { kind: "book",       left: "47%", size: 39, delay: 895, duration: 2205, drift: 8,   rotate: 14,  opacity: 0.96, color: "#fb7185", fall: "30vh" },
  { kind: "calculator", left: "64%", size: 38, delay: 1102, duration: 1998, drift: -12, rotate: -14, opacity: 0.95, color: "#a78bfa", fall: "33vh" },
  // Right column
  { kind: "laptop",     left: "87%", size: 58, delay: 59, duration: 3041, drift: -24, rotate: -12, opacity: 0.99, color: "#60a5fa", fall: "72vh" },
  { kind: "book",       left: "93%", size: 49, delay: 207, duration: 2893, drift: 16,  rotate: 14,  opacity: 1,    color: "#fbbf24", fall: "74vh" },
  { kind: "calculator", left: "81%", size: 42, delay: 369, duration: 2731, drift: -16, rotate: 12,  opacity: 0.97, color: "#34d399", fall: "70vh" },
  { kind: "pen",        left: "95%", size: 45, delay: 517, duration: 2583, drift: -20, rotate: -20, opacity: 0.98, color: "#f87171", fall: "71vh" },
  { kind: "book",       left: "77%", size: 39, delay: 665, duration: 2435, drift: 12,  rotate: -16, opacity: 0.96, color: "#fb7185", fall: "69vh" },
  { kind: "laptop",     left: "90%", size: 44, delay: 812, duration: 2288, drift: -14, rotate: 16,  opacity: 0.95, color: "#38bdf8", fall: "68vh" },
  { kind: "calculator", left: "84%", size: 38, delay: 959, duration: 2141, drift: 18,  rotate: -12, opacity: 0.95, color: "#f59e0b", fall: "70vh" },
];

function StudyItemIcon({ kind, color }: { kind: StudyItemKind; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 2.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="h-full w-full" style={{ filter: "drop-shadow(0 5px 12px rgba(0,0,0,0.55)) drop-shadow(0 0 3px rgba(255,255,255,0.35))" }}>
      {kind === "book" && (
        <g {...common}>
          <path d="M24 10 C19 6 12 5.5 7 7 V38 C12 36.5 19 37 24 41 C29 37 36 36.5 41 38 V7 C36 5.5 29 6 24 10Z" fill={color} fillOpacity={0.88} />
          <path d="M24 10 V41" />
        </g>
      )}
      {kind === "laptop" && (
        <g {...common}>
          <rect x="10" y="10" width="28" height="20" rx="2.5" fill={color} fillOpacity={0.88} />
          <path d="M6 36 H42 L39 30 H9 Z" fill={color} fillOpacity={0.65} />
          <path d="M17 17 L22 20 L17 23 M26 24 H32" />
        </g>
      )}
      {kind === "pen" && (
        <g {...common}>
          <path d="M34 6 L42 14 L20 36 L10 40 L14 30 Z" fill={color} fillOpacity={0.88} />
          <path d="M30 10 L38 18" />
        </g>
      )}
      {kind === "calculator" && (
        <g {...common}>
          <rect x="13" y="6" width="22" height="36" rx="3" fill={color} fillOpacity={0.88} />
          <rect x="17" y="11" width="14" height="7" rx="1.5" />
          <path d="M18 24h.01M24 24h.01M30 24h.01M18 30h.01M24 30h.01M30 30h.01M18 36h.01M24 36h.01M30 36h.01" strokeWidth={3.4} />
        </g>
      )}
    </svg>
  );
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
  const [candidate, setCandidate] = useState(0);
  const imageSrc = candidate < IMAGE_CANDIDATES.length ? IMAGE_CANDIDATES[candidate] : null;
  const lineRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const studentRef = useRef<HTMLDivElement>(null);
  const waveWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Already played in this tab session: layout's inline script hid it via
    // CSS before first paint — just unmount, no waiting on every reload.
    if (document.documentElement.hasAttribute("data-intro-seen")) {
      timers.push(setTimeout(() => setPhase("done"), 0));
      return () => timers.forEach(clearTimeout);
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const finish = () => {
      document.body.style.overflow = prevOverflow;
      try { sessionStorage.setItem("study-guide:intro-seen", "1"); } catch { /* private mode */ }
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
            const eased = t; // steady linear walk, synced to counter
            if (lineRef.current) {
              // Wave spans the full walk width edge-to-edge from the start;
              // it settles in (scaleY/opacity) over the first 12% so its
              // tips always align exactly with the student's start/end.
              const settle = Math.min(t / 0.12, 1);
              lineRef.current.style.transform =
                `translate3d(0,0,0) scaleY(${0.4 + settle * 0.6})`;
              lineRef.current.style.opacity = `${settle}`;
            }
            if (counterRef.current) {
              counterRef.current.textContent = `${Math.round(eased * 100)}%`;
            }
            if (studentRef.current && waveWrapRef.current) {
              const w = waveWrapRef.current.clientWidth;
              studentRef.current.style.transform =
                `translate3d(${eased * w}px,0,0)`;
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
  const panelImage = (position: "top" | "bottom") =>
    imageSrc ? (
      // Plain <img> (not next/image): the file is user-supplied at runtime,
      // so no optimizer/config can block it. onError walks the candidates.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageSrc}
        alt=""
        fetchPriority="high"
        onError={() => setCandidate((c) => c + 1)}
        className="absolute left-0 z-10 h-[100vh] w-full object-cover"
        style={{
          [position]: 0,
          animation: "preloader-bg-in 900ms ease-out both",
        }}
      />
    ) : null;

  return (
    <div
      aria-hidden
      data-preloader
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
          0% { transform: translate3d(-50%,-50%,0) scale(0.2); opacity:0.85; }
          100% { transform: translate3d(-50%,-50%,0) scale(3.2); opacity:0; }
        }
        @keyframes preloader-splash {
          0% { transform: translate3d(-50%,-50%,0) scale(1); opacity:1; }
          55% { transform: translate3d(calc(-50% + var(--mx)), calc(-50% + var(--my)), 0) scale(0.85); opacity:0.95; }
          100% { transform: translate3d(calc(-50% + var(--ex)), calc(-50% + var(--ey)), 0) scale(0.25); opacity:0; }
        }
        @keyframes preloader-wave-flow {
          from { transform: translate3d(0,0,0); }
          to { transform: translate3d(-50%,0,0); }
        }
        @keyframes preloader-student-bob {
          0%,100% { transform: translate3d(0,0,0); }
          50% { transform: translate3d(0,-3px,0); }
        }
        @keyframes preloader-limb-a {
          0%,100% { transform: rotate(24deg); }
          50% { transform: rotate(-24deg); }
        }
        @keyframes preloader-limb-b {
          0%,100% { transform: rotate(-24deg); }
          50% { transform: rotate(24deg); }
        }
        @keyframes preloader-fall {
          0% { transform: translate3d(0,-12vh,0) rotate(0deg); opacity:0; }
          12% { opacity: var(--item-opacity); }
          92% { opacity: var(--item-opacity); }
          100% { transform: translate3d(var(--drift), var(--fall), 0) rotate(var(--rotate)); opacity:0; }
        }
        @keyframes preloader-bg-in {
          from { transform: scale(1.06); opacity:0.4; }
          to { transform: scale(1); opacity:1; }
        }
      `}</style>

      {/* Split exit panels (top / bottom halves of the scene) */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-[#141a24] transition-transform duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
        style={{ transform: exiting ? "translate3d(0,-100%,0)" : "translate3d(0,0,0)" }}
      >
        <div className="absolute inset-x-0 top-0 z-0 h-[100vh]">
          <FallbackScene />
        </div>
        {panelImage("top")}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-[#141a24] transition-transform duration-[650ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
        style={{ transform: exiting ? "translate3d(0,100%,0)" : "translate3d(0,0,0)" }}
      >
        <div className="absolute inset-x-0 bottom-0 z-0 h-[100vh]">
          <FallbackScene />
        </div>
        {panelImage("bottom")}
      </div>

      {/* Entrance zoom + vignette/glass overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-500"
        style={{
          opacity: exiting ? 0 : 1,
          background:
            "radial-gradient(ellipse at center, rgba(10,14,20,0.05) 0%, rgba(10,14,20,0.28) 68%, rgba(6,9,14,0.55) 100%)",
          animation: "preloader-bg-in 900ms ease-out both",
        }}
      />

      {/* Water drop -> center */}
      {phase === "drop" && (
        <div
          className="absolute left-1/2 top-1/2 z-30 h-7 w-5 will-change-transform"
          style={{
            borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
            background:
              "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.95), rgba(165,205,255,0.75) 45%, rgba(90,150,230,0.9))",
            boxShadow: "0 6px 24px rgba(120,180,255,0.45)",
            animation: `preloader-drop ${DROP_MS}ms cubic-bezier(0.55,0,0.85,0.36) both`,
          }}
        />
      )}

      {/* Gently falling study items (peripheral, loading phase only) */}
      {(phase === "drop" || phase === "loading") &&
        FALLING_ITEMS.map((item, i) => (
          <div
            key={i}
            aria-hidden
            className="absolute top-0 z-[25] will-change-transform"
            style={
              {
                left: item.left,
                width: item.size,
                height: item.size,
                "--drift": `${item.drift}px`,
                "--rotate": `${item.rotate}deg`,
                "--item-opacity": item.opacity,
                "--fall": item.fall,
                animation: `preloader-fall ${item.duration}ms ease-in-out ${item.delay}ms both`,
              } as React.CSSProperties
            }
          >
            <StudyItemIcon kind={item.kind} color={item.color} />
          </div>
        ))}

      {/* Radial water splash + impact ripple, fired the moment the drop
          hits center (phase flips to "loading" at DROP_MS). Pure CSS
          translate3d/scale/opacity — no particle library. */}
      {phase === "loading" && (
        <>
          <div
            className="absolute left-1/2 top-1/2 z-30 h-10 w-10 rounded-full border border-white/70 will-change-transform"
            style={{ animation: "preloader-ripple 750ms ease-out both" }}
          />
          <div
            className="absolute left-1/2 top-1/2 z-30 h-16 w-16 rounded-full border border-white/35 will-change-transform"
            style={{ animation: "preloader-ripple 900ms ease-out 90ms both" }}
          />
          {SPLASH_DROPLETS.map((d, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 z-30 rounded-full will-change-transform"
              style={
                {
                  width: d.size,
                  height: d.size,
                  background:
                    "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.98), rgba(165,205,255,0.8) 50%, rgba(90,150,230,0.9))",
                  boxShadow: "0 2px 10px rgba(120,180,255,0.5)",
                  "--mx": `${d.mx}px`,
                  "--my": `${d.my}px`,
                  "--ex": `${d.ex}px`,
                  "--ey": `${d.ey}px`,
                  animation: `preloader-splash 640ms cubic-bezier(0.22,0.61,0.36,1) ${d.delay}ms both`,
                } as React.CSSProperties
              }
            />
          ))}
        </>
      )}

      {/* Animated water wave + walking student + LOADING counter.
          Wave expands from center (scaleX, synced to counter); the student
          walks left->right across it over the same progress. */}
      <div
        className="absolute inset-0 z-30 transition-opacity duration-300"
        style={{ opacity: exiting ? 0 : 1 }}
      >
        <div
          ref={waveWrapRef}
          className="absolute left-1/2 top-1/2 w-[min(560px,84vw)] -translate-x-1/2"
        >
          {/* Student (2.5D vector, backpack) walking across the wave */}
          <div
            ref={studentRef}
            className="absolute bottom-[10px] left-0 z-10 will-change-transform"
            style={{ transform: "translate3d(0,0,0)" }}
          >
            <div style={{ animation: "preloader-student-bob 560ms ease-in-out infinite" }}>
              <svg width="34" height="46" viewBox="0 0 34 46" aria-hidden className="-translate-x-1/2">
                {/* backpack */}
                <rect x="3" y="14" width="9" height="14" rx="3.5" fill="#f59e0b" />
                <rect x="5.5" y="17" width="4" height="6" rx="1.5" fill="#b45309" />
                {/* torso */}
                <path d="M14 13 Q17 11 20 13 L21 26 L13 26 Z" fill="#2563eb" />
                {/* head */}
                <circle cx="17" cy="8" r="5" fill="#f2c79b" />
                <path d="M12 8 Q12 2.5 17 2.5 Q22 2.5 22 8 Q19 5.5 17 5.5 Q15 5.5 12 8Z" fill="#1f2937" />
                {/* arm (swings opposite to front leg) */}
                <g style={{ transformOrigin: "19px 15px", animation: "preloader-limb-b 560ms ease-in-out infinite" }}>
                  <path d="M19 15 L23 23" stroke="#f2c79b" strokeWidth="3.4" strokeLinecap="round" />
                </g>
                {/* legs: natural stride */}
                <g style={{ transformOrigin: "15px 26px", animation: "preloader-limb-a 560ms ease-in-out infinite" }}>
                  <path d="M15 26 L14 38" stroke="#1e3a5f" strokeWidth="4" strokeLinecap="round" />
                  <path d="M14 38 L18 38" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
                </g>
                <g style={{ transformOrigin: "19px 26px", animation: "preloader-limb-b 560ms ease-in-out infinite" }}>
                  <path d="M19 26 L20 38" stroke="#2b4c7e" strokeWidth="4" strokeLinecap="round" />
                  <path d="M20 38 L24 38" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
                </g>
              </svg>
            </div>
          </div>

          {/* Flowing water wave line (expands from center via scaleX) */}
          <div
            ref={lineRef}
            className="relative h-[22px] w-full origin-center overflow-hidden will-change-transform"
            style={{ transform: "translate3d(0,0,0) scaleY(0.4)", opacity: 0 }}
          >
            <svg
              aria-hidden
              className="absolute left-0 top-0 h-full w-[200%] will-change-transform"
              viewBox="0 0 1120 22"
              preserveAspectRatio="none"
              style={{ animation: "preloader-wave-flow 1.6s linear infinite" }}
            >
              <path
                d="M0 11 Q35 2 70 11 T140 11 T210 11 T280 11 T350 11 T420 11 T490 11 T560 11 T630 11 T700 11 T770 11 T840 11 T910 11 T980 11 T1050 11 T1120 11"
                fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth="2.5" strokeLinecap="round"
              />
              <path
                d="M0 15 Q35 7 70 15 T140 15 T210 15 T280 15 T350 15 T420 15 T490 15 T560 15 T630 15 T700 15 T770 15 T840 15 T910 15 T980 15 T1050 15 T1120 15"
                fill="none" stroke="rgba(147,197,253,0.55)" strokeWidth="2" strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="absolute left-1/2 top-1/2 mt-10 -translate-x-1/2 text-center">
          <p className="inline-block rounded-full border border-white/25 bg-black/35 px-5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-[3px]">
            <span
              className="bg-gradient-to-r from-amber-200 via-orange-300 to-sky-300 bg-clip-text text-base font-bold uppercase tracking-[0.55em] text-transparent sm:text-lg"
              style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.65))" }}
            >
              Loading
            </span>
          </p>
          <span
            ref={counterRef}
            className="mt-1.5 block text-sm font-medium tracking-[0.35em] text-white/90 tabular-nums"
          >
            0%
          </span>
        </div>
      </div>
    </div>
  );
}
