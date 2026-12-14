#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[SISTEMA DE GUARDIA] Preparando Backend..."
cd "$DIR/backend"
if [ ! -d "venv" ]; then
  python3 -m venv venv
fi
source venv/bin/activate
python -m pip install -q -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 &
BACK_PID=$!

echo "[SISTEMA DE GUARDIA] Preparando Frontend..."
cd "$DIR/frontend"
if [ ! -d "node_modules" ]; then
  npm install
fi
npm run dev &
FRONT_PID=$!

trap "kill $BACK_PID $FRONT_PID 2>/dev/null" EXIT
wait
