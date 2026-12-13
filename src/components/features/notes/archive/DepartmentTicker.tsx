"use client";

import { archiveDepartments } from "@/lib/archive/tokens";

/** Black department ticker. CSS loop pauses on hover; reduced-motion stops it in globals.css. */
export function DepartmentTicker() {
  const row = [...archiveDepartments, ...archiveDepartments];
  return (
    <section id="departments" aria-label="Departments" className="overflow-hidden bg-[#17150f] py-4">
      <div className="archive-marquee flex w-max items-center gap-10 pr-10">
        {[0, 1].map((half) => (
          <div key={half} aria-hidden={half === 1} className="flex items-center gap-10">
            {row.map((dept, i) => (
              <span key={`${half}-${dept}-${i}`} className="flex items-center gap-10 whitespace-nowrap font-mono text-xs font-bold tracking-[0.28em] text-[#fafaf7]">
                {dept} <span className="text-[#d9a441]">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
