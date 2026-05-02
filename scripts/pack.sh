#!/usr/bin/env bash
# Produce a clean ZIP of the AIMAP source for sharing.
# Excludes node_modules, build output, secrets, and editor cruft.
#
# Usage:  pnpm pack
# Output: dist-pack/aimap-<date>.zip

set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"

OUT_DIR="dist-pack"
DATE_TAG="$(date +%Y%m%d)"
ZIP_NAME="aimap-${DATE_TAG}.zip"
ZIP_PATH="${OUT_DIR}/${ZIP_NAME}"

mkdir -p "${OUT_DIR}"
rm -f "${ZIP_PATH}"

# Hard guard: do not pack a real .env. Verify exclusion below works.
if [ -f "backend/.env" ]; then
  echo "[pack] backend/.env exists; will be excluded from the zip."
fi

# Exclusions:
#  - dependency caches
#  - build output
#  - real env files (NOT .env.example)
#  - editor / OS / VCS cruft
#  - the pack output itself
zip -r "${ZIP_PATH}" . \
  -x "*/node_modules/*" \
  -x "node_modules/*" \
  -x "*/dist/*" \
  -x "dist/*" \
  -x "${OUT_DIR}/*" \
  -x "*.tsbuildinfo" \
  -x "*.log" \
  -x ".DS_Store" \
  -x "*/.DS_Store" \
  -x ".env" \
  -x "*/.env" \
  -x ".env.local" \
  -x "*/.env.local" \
  -x ".env.*.local" \
  -x "*/.env.*.local" \
  -x ".git/*" \
  -x ".claude/*" \
  -x "coverage/*" \
  -x ".vscode/*" \
  -x ".idea/*" \
  > /dev/null

# Sanity check: make sure no real .env leaked in.
if unzip -l "${ZIP_PATH}" | grep -E "(^|/)\\.env([[:space:]]|$)" >/dev/null; then
  echo "[pack] FATAL: a .env file was included in the zip. Aborting." >&2
  rm -f "${ZIP_PATH}"
  exit 1
fi

SIZE=$(du -h "${ZIP_PATH}" | cut -f1)
echo ""
echo "✓ ${ZIP_PATH} (${SIZE})"
echo ""
echo "Send this file to your friend along with QUICKSTART.md instructions"
echo "(already inside the zip)."
