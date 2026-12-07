#!/usr/bin/env bash
# Run the e2e suite in WebKit and Firefox (Playwright 1.48) without changing the project.
# Usage: npm run build && testing/cross-engine/run.sh [project ...]
#   projects: firefox webkit webkit-tall webkit-iphone (default: firefox webkit-tall webkit-iphone)
# Work folder: $IMITATIO_XENGINE_DIR (default: a folder in your temporary directory).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export IMITATIO_DIR="$(cd "$HERE/../.." && pwd)"
WORK="${IMITATIO_XENGINE_DIR:-${TMPDIR:-/tmp}/imitatio-cross-engine}"
mkdir -p "$WORK"
cd "$WORK"
if [ ! -d node_modules/@playwright/test ]; then
  npm init -y >/dev/null
  npm install --no-audit --no-fund -D @playwright/test@1.48.2 fflate@0.8.3 >/dev/null
fi
export PLAYWRIGHT_BROWSERS_PATH="$WORK/browsers"
npx playwright install webkit firefox
rm -rf tests && mkdir -p tests
cp -R "$IMITATIO_DIR/tests/e2e" "$IMITATIO_DIR/tests/fixtures" tests/
cp "$HERE/playwright.config.ts" .
PROJECTS=("$@")
[ ${#PROJECTS[@]} -eq 0 ] && PROJECTS=(firefox webkit-tall webkit-iphone)
for p in "${PROJECTS[@]}"; do
  echo "=== $p"
  npx playwright test --project="$p" || true
done
echo "Results: $WORK/results.json (last project). See docs/VALIDATION_REPORT.md §1.3 for how failures were classified."
