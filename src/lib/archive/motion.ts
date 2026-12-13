import type { Transition, Variants } from "framer-motion";

/** Spring presets matched to the Framer Archive animation timings (0.3-0.6s). */
export const archiveSpring: Transition = { type: "spring", duration: 0.45, bounce: 0.18 };
export const archiveTap: Transition = { type: "spring", duration: 0.3, bounce: 0.2 };

export const riseIn: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay: number = 0) => ({
    opacity: 1, y: 0,
    transition: { type: "spring", duration: 0.46, bounce: 0.12, delay },
  }),
};

export const staggerParent: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};
