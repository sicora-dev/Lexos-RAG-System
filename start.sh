#!/bin/bash
set -e

cd "$(dirname "$0")"

trap 'kill 0' EXIT

echo "=== Léxos · Iniciando ==="

# Backend
echo "[backend] uvicorn en :8000"
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8000 &
BACK_PID=$!
cd ..

# Frontend
echo "[frontend] vite en :5173"
cd frontend
bun run dev &
FRONT_PID=$!
cd ..

echo ""
echo "  Backend:  http://localhost:8000/docs"
echo "  Frontend: http://localhost:5173"
echo ""
echo "Ctrl+C para detener ambos."

wait
