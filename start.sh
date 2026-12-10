#!/usr/bin/env bash
# MunchyKronos - arranque del servicio único de Render (backend + frontend).
#   - API NestJS  -> puerto interno 3001
#   - Next.js     -> puerto público $PORT (inyectado por Render)
set -euo pipefail

echo "[start] Iniciando API NestJS en :3001 (interno)..."
(cd apps/api && API_PORT=3001 node dist/main.js) &
API_PID=$!

echo "[start] Iniciando Next.js en :${PORT} (público)..."
(cd apps/web && node_modules/.bin/next start -p "$PORT") &
WEB_PID=$!

cleanup() {
  kill "$API_PID" "$WEB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Si cualquiera de los dos procesos termina, se detiene el otro.
wait -n "$API_PID" "$WEB_PID"
