#!/bin/bash
set -e

cd "$(dirname "$0")"

echo "=== Léxos · Setup ==="

# Backend
echo ""
echo "[1/2] Backend (Python + FastAPI)"
cd backend
if [ ! -d ".venv" ]; then
  echo "  → Creando virtualenv..."
  python3 -m venv .venv
fi
source .venv/bin/activate
echo "  → Instalando dependencias..."
pip install -q -r requirements.txt
cd ..

# Frontend
echo ""
echo "[2/2] Frontend (React + Vite)"
cd frontend
if [ ! -d "node_modules" ]; then
  echo "  → Instalando dependencias..."
  bun install
fi
cd ..

echo ""
echo "=== Setup completado ==="
echo ""
echo "Para iniciar:"
echo "  Terminal 1:  cd backend && source .venv/bin/activate && uvicorn main:app --reload --port 8000"
echo "  Terminal 2:  cd frontend && bun run dev"
echo ""
echo "O ejecuta:  ./start.sh"
