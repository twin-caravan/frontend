#!/usr/bin/env bash
set -euo pipefail

frontend=$(cd "$(dirname "$0")/.." && pwd)
backend=$(cd "$frontend/../backend" && pwd)
tmp=$(mktemp -d)

# Refuse to use an existing demo server: the tests change inventory.
for port in 8080 8001; do
    if curl -s --max-time 1 "http://127.0.0.1:$port/health" >/dev/null; then
        rmdir "$tmp"
        printf 'Local port %s is already serving HTTP.\n' "$port" >&2
        exit 1
    fi
done

unset OPENAI_API_KEY
CARAVAN_DB="$tmp/test.sqlite3" AI_BASE_URL=http://127.0.0.1:8001 \
    bash "$backend/scripts/local.sh" >"$tmp/servers.log" 2>&1 &
pid=$!
cleanup() {
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    rm -f "$tmp/servers.log" "$tmp/test.sqlite3" "$tmp/test.sqlite3-journal"
    rmdir "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

for attempt in {1..30}; do
    if ! kill -0 "$pid"; then
        cat "$tmp/servers.log" >&2
        exit 1
    fi
    if curl -fs http://127.0.0.1:8001/health >/dev/null &&
       curl -fs http://127.0.0.1:8080/health >/dev/null; then
        node "$frontend/tests/api.integration.mjs"
        node "$frontend/tests/api.errors.mjs"
        exit
    fi
    sleep 0.25
done
cat "$tmp/servers.log" >&2
exit 1
