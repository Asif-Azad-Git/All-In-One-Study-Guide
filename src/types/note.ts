export type NoteFileType = "pdf" | "text" | "drive";

export interface Note {
  id: string;
  title: string;
  slug: string;
  department: string;
  semester: string;
  courseCode: string;
  courseTitle: string;
  author: string;
  createdAt: string; // ISO 8601 date string
  upvotes: number;
  downloads: number;
  tags: string[];
  /** Markdown summary shown in the reader modal. */
  content: string;
  fileUrl: string;
  fileName: string;
  fileSize: string;
  fileType: NoteFileType;
  isProtected: boolean;
  /** Only present when isProtected is true. Never expose to the client in production. */
  password?: string;
}
