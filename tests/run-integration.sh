#!/usr/bin/env bash
set -euo pipefail

frontend=$(cd "$(dirname "$0")/.." && pwd)
backend=$(cd "$frontend/../backend" && pwd)
tmp=$(mktemp -d)

# Use the backend launcher to own the servers and the isolated demo database.
FRONTEND_ORIGIN=http://localhost:5173 bash "$backend/scripts/local.sh" demo >"$tmp/servers.log" 2>&1 &
pid=$!
cleanup() {
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    rm -f "$tmp/servers.log"
    rmdir "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

for attempt in {1..60}; do
    if ! kill -0 "$pid"; then
        cat "$tmp/servers.log" >&2
        exit 1
    fi
    if grep -q "^Fresh demo ready at " "$tmp/servers.log"; then
        node "$frontend/tests/api.integration.mjs"
        node "$frontend/tests/api.errors.mjs"
        exit
    fi
    sleep 0.25
done
cat "$tmp/servers.log" >&2
exit 1
