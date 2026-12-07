#!/bin/sh
# Builds Imitatio 0.1 (the version currently live) and the working copy, then checks in
# real Chrome: 0.1 library -> 0.2 pre-upgrade backup -> upgrade -> 0.1 refuses the
# upgraded library -> manual recovery in 0.1 from the pre-upgrade backup.
# Usage: testing/upgrade/run.sh   (needs Google Chrome; set CHROME to override its path)
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
WORK=$(mktemp -d)
echo "Working folder: $WORK"
git -C "$ROOT" archive production-0.1.0-live | (mkdir -p "$WORK/v01src" && tar -x -C "$WORK/v01src")
(cd "$WORK/v01src" && npm ci --silent && npx vite build --outDir "$WORK/v01/dist" >/dev/null)
(cd "$ROOT" && npx vite build --outDir "$WORK/v02/dist" --emptyOutDir >/dev/null)
cd "$ROOT" && ROOT="$ROOT" WORK="$WORK" node testing/upgrade/recovery.mjs
