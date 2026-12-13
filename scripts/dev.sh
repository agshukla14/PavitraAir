#!/usr/bin/env bash
# PavitraAir Concurrent Development Environment Runner (POSIX/Linux/macOS)
# Starts FastAPI backend (port 8000) and Vite frontend (port 5173) together.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

BACKEND_DIR="${REPO_ROOT}/backend"
FRONTEND_DIR="${REPO_ROOT}/frontend"

if [ -f "${BACKEND_DIR}/.venv/bin/python" ]; then
    PYTHON_EXE="${BACKEND_DIR}/.venv/bin/python"
elif [ -f "${BACKEND_DIR}/.venv/Scripts/python.exe" ]; then
    PYTHON_EXE="${BACKEND_DIR}/.venv/Scripts/python.exe"
else
    PYTHON_EXE="python3"
fi

echo "=========================================================="
echo "        PavitraAir Development Server Launcher            "
echo "=========================================================="
echo "Starting Backend on http://127.0.0.1:8000 ..."
echo "Starting Frontend on http://127.0.0.1:5173 ..."
echo "Press Ctrl+C to shut down both processes."
echo ""

cleanup() {
    echo ""
    echo "Stopping PavitraAir dev services..."
    if [ -n "$BACKEND_PID" ]; then
        kill "$BACKEND_PID" 2>/dev/null || true
    fi
    if [ -n "$FRONTEND_PID" ]; then
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi
    echo "Servers stopped."
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# Start backend
(cd "${BACKEND_DIR}" && "${PYTHON_EXE}" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!

# Start frontend
(cd "${FRONTEND_DIR}" && npm run dev) &
FRONTEND_PID=$!

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
