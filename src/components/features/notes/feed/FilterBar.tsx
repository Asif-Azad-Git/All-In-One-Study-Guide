"use client";

import { Bookmark, Search } from "lucide-react";

export function FilterBar({
  query,
  onQueryChange,
  department,
  onDepartmentChange,
  semester,
  onSemesterChange,
  departments,
  semesters,
  showBookmarksOnly,
  onToggleBookmarksOnly,
  resultCount,
}: {
  query: string;
  onQueryChange: (v: string) => void;
  department: string;
  onDepartmentChange: (v: string) => void;
  semester: string;
  onSemesterChange: (v: string) => void;
  departments: string[];
  semesters: string[];
  showBookmarksOnly: boolean;
  onToggleBookmarksOnly: () => void;
  resultCount: number;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search title, course, author, tag…"
            className="h-10 w-full rounded-lg border border-white/10 bg-zinc-950 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-white/30"
          />
        </label>

        <select
          value={department}
          onChange={(e) => onDepartmentChange(e.target.value)}
          aria-label="Filter by department"
          className="h-10 rounded-lg border border-white/10 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus:border-white/30"
        >
          <option value="All">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={semester}
          onChange={(e) => onSemesterChange(e.target.value)}
          aria-label="Filter by semester"
          className="h-10 rounded-lg border border-white/10 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus:border-white/30"
        >
          <option value="All">All semesters</option>
          {semesters.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleBookmarksOnly}
          aria-pressed={showBookmarksOnly}
          className={
            showBookmarksOnly
              ? "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/30 bg-white px-3 text-sm text-zinc-950"
              : "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-200 hover:bg-white/10"
          }
        >
          <Bookmark
            className="size-4"
            fill={showBookmarksOnly ? "currentColor" : "none"}
          />
          Bookmarks
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        {resultCount} note{resultCount === 1 ? "" : "s"} found
      </p>
    </div>
  );
}
