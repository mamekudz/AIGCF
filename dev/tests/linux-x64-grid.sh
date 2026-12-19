#!/bin/bash
# Linux x64 acceptance for the shared grid, loopback browser and optional Bolo process.
# macOS is outside this script. It does not replace Windows node_modules.
set -eu
ROOT=$(cd "$(dirname "$(readlink -f "$0")")/../.." && pwd)
NODE_VERSION=22.19.0
NODE_SHA256=c0649af18e6a24f6fe5535a3e86b341dd49a8e71117c8b68bde973ef834f16f2
PREFIX="$HOME/.local/aigcf"
NODE_HOME="$PREFIX/node-v$NODE_VERSION-linux-x64"
CACHE="$PREFIX/cache"
WORK="$PREFIX/checkout"
BROWSER="$PREFIX/browser"
LIBS="$PREFIX/browser-libs"
EVIDENCE="$ROOT/.local/linux-evidence"
mkdir -p "$CACHE" "$EVIDENCE"
if [ ! -x "$NODE_HOME/bin/node" ]; then
    TARBALL="$CACHE/node-v$NODE_VERSION-linux-x64.tar.xz"
    curl -fsSL "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz" -o "$TARBALL"
    echo "$NODE_SHA256  $TARBALL" | sha256sum -c -
    tar -xJf "$TARBALL" -C "$PREFIX"
fi
export PATH="$NODE_HOME/bin:$PATH"
case "$(node -v)" in
    "v$NODE_VERSION") ;;
    *) echo "unexpected_node_version $(node -v)" >&2; exit 1 ;;
esac
PYTHON=$(python3 -c 'import sys; print(sys.executable)')
rm -rf "$WORK"
mkdir -p "$WORK"
tar -C "$ROOT" \
    --exclude node_modules --exclude .local --exclude dist --exclude .git \
    --exclude temp --exclude coverage --exclude .microgulp \
    -cf - . | tar -C "$WORK" -xf -
(cd "$WORK" && npm ci --cache "$CACHE/npm")
if [ ! -d "$BROWSER/node_modules/playwright" ]; then
    mkdir -p "$BROWSER"
    (cd "$BROWSER" && npm init -y >/dev/null && npm install playwright@1.62.1 --cache "$CACHE/npm")
fi
(cd "$BROWSER" && npx playwright install chromium)
cat > "$BROWSER/deps.mjs" <<'EOF'
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export function launch() {
    return require("playwright").chromium.launch({ headless: true });
}
EOF
rm -rf "$LIBS"
mkdir -p "$CACHE/debs" "$LIBS"
rm -f "$CACHE/debs"/*.deb
(cd "$CACHE/debs" && apt-get download libnss3 libnspr4 libasound2t64)
for pkg in "$CACHE/debs"/*.deb; do dpkg-deb -x "$pkg" "$LIBS"; done
export LD_LIBRARY_PATH="$LIBS/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export AIGCF_PYTHON="$PYTHON"
export AIGCF_REFERENCE_ROOT="$BROWSER"
cd "$WORK"
set +e
node --test dev/tests/process-agent.test.mjs >"$EVIDENCE/process.txt" 2>&1
PROCESS=$?
node --test dev/tests/game-profile.test.mjs >"$EVIDENCE/profile.txt" 2>&1
PROFILE=$?
node --test dev/tests/browser-coupling.test.mjs >"$EVIDENCE/coupling.txt" 2>&1
COUPLING=$?
BOLO=skipped
if [ -n "${AIGCF_BOLO_ROOT:-}" ] && [ -d "$AIGCF_BOLO_ROOT" ]; then
    node dev/tools/bolo-process.mjs >"$EVIDENCE/bolo.txt" 2>&1
    BOLO=$?
fi
set -e
node --input-type=module -e '
import { writeFileSync } from "node:fs";
const evidence = process.argv[1];
writeFileSync(evidence + "/acceptance.json", JSON.stringify({
    format: "aigcf-linux-grid-acceptance/1",
    uname: process.argv[2],
    node: process.argv[3],
    python: process.argv[4],
    playwright: "1.62.1",
    process: Number(process.argv[5]),
    profile: Number(process.argv[6]),
    coupling: Number(process.argv[7]),
    bolo: process.argv[8],
    omitted: ["macOS ARM64"]
}, null, 4) + "\n");
' "$EVIDENCE" "$(uname -srm)" "$(node -v)" "$PYTHON" "$PROCESS" "$PROFILE" "$COUPLING" "$BOLO"
echo "process=$PROCESS profile=$PROFILE coupling=$COUPLING bolo=$BOLO"
for report in process profile coupling; do grep -q '# skipped 0' "$EVIDENCE/$report.txt"; done
test "$PROCESS" -eq 0 && test "$PROFILE" -eq 0 && test "$COUPLING" -eq 0 && { [ "$BOLO" = "skipped" ] || [ "$BOLO" = "0" ]; }
