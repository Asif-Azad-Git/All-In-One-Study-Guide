"use client";

import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";
import { MagnifyText } from "@/components/features/home/MagnifyText";

export function FeaturedHeading() {
  return (
    <Reveal>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
        <h2 className="font-display text-4xl font-medium tracking-[-0.01em] text-[#17150f] sm:text-5xl"><MagnifyText text="FEATURED NOTES" /></h2>
        <p className="pb-2 font-mono text-[11px] font-bold tracking-[0.18em] text-[#6f6a5e]">— CURATED THIS WEEK</p>
        <span className="mb-4 hidden h-px flex-1 bg-[#d8d0bd] md:block" />
        <a href="#notes" className="mb-1 inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#17150f] hover:text-[#9a741f]">
          VIEW ALL NOTES <ArrowRight className="size-4" />
        </a>
      </div>
    </Reveal>
  );
}
