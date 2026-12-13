import type { Note } from "@/types/note";

export type ArchiveNote = Note & { topics: string };

function note(partial: Partial<ArchiveNote> & Pick<ArchiveNote, "id" | "title" | "courseCode" | "topics">): ArchiveNote {
  return {
    slug: partial.id, department: "CSE", semester: "Fall 2026-27", courseTitle: partial.title,
    author: "Shared by students", createdAt: "2026-12-10T10:00:00.000Z", upvotes: 0, downloads: 0,
    tags: [], content: "Student-curated summary. Open the full note to study the complete material.",
    fileUrl: "", fileName: "", fileSize: "", fileType: "pdf", isProtected: false, ...partial,
  };
}

/** Demo fallback shown until Supabase returns real uploads. No invented counts are displayed. */
export const featuredNotes: ArchiveNote[] = [
  note({ id: "archive-cse-4211", title: "Machine Learning — Midterm Notes", courseCode: "CSE 4211", topics: "LINEAR REGRESSION • NEURAL NETS • EXAM PREP", tags: ["ML", "EXAMPREP", "CSE"], fileType: "pdf" }),
  note({ id: "archive-cse-3102", title: "Algorithms & Data Structures", courseCode: "CSE 3102", topics: "GRAPHS • DYNAMIC PROGRAMMING • GREEDY", tags: ["ALGORITHMS", "DSA"], fileType: "pdf" }),
  note({ id: "archive-eee-2205", title: "Digital Logic Design — Lecture Notes", courseCode: "EEE 2205", department: "EEE", topics: "BOOLEAN ALGEBRA • K-MAPS • CIRCUITS", tags: ["EEE", "DIGITALLOGIC"], fileType: "pdf" }),
  note({ id: "archive-cse-4301", title: "Database Systems — Revision Notes", courseCode: "CSE 4301", topics: "SQL • NORMALIZATION • INDEXING", tags: ["DBMS", "SQL"], fileType: "text" }),
  note({ id: "archive-math-2501", title: "Linear Algebra — Reference Sheet", courseCode: "MATH 2501", department: "MATH", topics: "EIGENVECTORS • MATRICES • GUIDE", tags: ["MATH", "REFERENCE"], fileType: "text" }),
  note({ id: "archive-cse-4161", title: "Advanced Web Technology — Project Notes", courseCode: "CSE 4161", topics: "NESTJS • SUPABASE • API DESIGN", tags: ["WEBTECH", "PROJECT"], fileType: "drive" }),
];
