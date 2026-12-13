#!/usr/bin/env bash
# Static smoke checks for the Archive frontend. Run from the repo root.
set -euo pipefail
fail=0
check() { if grep -rq "$1" "$2"; then echo "ok: $3"; else echo "FAIL: $3"; fail=1; fi; }
check "ALL NOTES." src/components/features/notes/archive/ArchiveHero.tsx "hero headline"
check "archive-marquee" src/app/globals.css "marquee CSS"
check "OPEN_UPLOAD_EVENT" src/components/features/notes/archive/UploadCta.tsx "upload CTA wiring"
check "fetchNotes" src/app/page.tsx "live notes fetch preserved"
check "verifyNoteDownload" src/app/page.tsx "download verification preserved"
check "prefers-reduced-motion" src/app/globals.css "reduced motion support"
exit "$fail"
