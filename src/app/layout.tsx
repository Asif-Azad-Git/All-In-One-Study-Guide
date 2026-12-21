import type { Metadata, Viewport } from "next";
import { Fraunces, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

// Body font is preloaded; display/mono fonts are only needed by secondary UI
// (dialogs, labels), so they load on demand instead of competing with first paint.
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", preload: false });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: "All-in-One University Study Guide — The Archive",
  description: "Student-curated university notes, organized by department and course.",
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
};

/**
 * Runs before first paint: if the intro already played in this tab session,
 * flag <html> so the preloader is hidden by CSS immediately (no flash, no wait).
 */
const introSeenScript = `try{if(sessionStorage.getItem("study-guide:intro-seen"))document.documentElement.setAttribute("data-intro-seen","")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${grotesk.variable} ${spaceMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introSeenScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-[#fafaf7] font-sans text-[#17150f]">
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
