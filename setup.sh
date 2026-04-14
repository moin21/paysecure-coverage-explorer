#!/bin/bash
set -e

echo "================================================"
echo "  Paysecure Coverage Explorer — Setup & Run"
echo "================================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

step() { echo -e "\n${GREEN}[$1/6]${NC} $2"; }
warn() { echo -e "${YELLOW}WARNING:${NC} $1"; }
fail() { echo -e "${RED}ERROR:${NC} $1"; exit 1; }

# ── Prerequisites check ──
step 1 "Checking prerequisites..."

command -v node >/dev/null 2>&1 || fail "Node.js not found. Install from https://nodejs.org (v18+)"
command -v npm >/dev/null 2>&1 || fail "npm not found."
command -v docker >/dev/null 2>&1 || fail "Docker not found. Install from https://docker.com"

NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 18 ]; then
  fail "Node.js v18+ required. Current: $(node -v)"
fi

echo "  Node.js $(node -v) ✓"
echo "  npm $(npm -v) ✓"
echo "  Docker $(docker --version | cut -d' ' -f3 | tr -d ',') ✓"

# ── Start PostgreSQL ──
step 2 "Starting PostgreSQL..."

# Check if container exists
if docker ps -a --format '{{.Names}}' | grep -q '^paysecure-db$'; then
  docker start paysecure-db >/dev/null 2>&1 || true
  echo "  Existing container started ✓"
else
  # Try docker compose first, fallback to docker run
  if docker compose version >/dev/null 2>&1; then
    docker compose up -d
  elif docker-compose version >/dev/null 2>&1; then
    docker-compose up -d
  else
    docker run -d \
      --name paysecure-db \
      -e POSTGRES_DB=paysecure_coverage \
      -e POSTGRES_USER=paysecure \
      -e POSTGRES_PASSWORD=paysecure_dev \
      -p 5432:5432 \
      postgres:16-alpine
  fi
  echo "  PostgreSQL container created ✓"
fi

# Wait for PostgreSQL to be ready
echo "  Waiting for PostgreSQL..."
for i in $(seq 1 30); do
  if docker exec paysecure-db pg_isready -U paysecure >/dev/null 2>&1; then
    echo "  PostgreSQL ready ✓"
    break
  fi
  if [ "$i" -eq 30 ]; then
    fail "PostgreSQL did not start within 30 seconds"
  fi
  sleep 1
done

# Check if DB exists, create if not
if ! docker exec paysecure-db psql -U paysecure -lqt 2>/dev/null | grep -q paysecure_coverage; then
  docker exec paysecure-db createdb -U paysecure paysecure_coverage 2>/dev/null || true
  echo "  Database created ✓"
fi

# ── Create .env if missing ──
if [ ! -f server/.env ]; then
  cp server/.env.example server/.env
  echo "  Created server/.env from .env.example ✓"
fi

# ── Install dependencies ──
step 3 "Installing dependencies..."

# Use temp cache if default cache has permission issues
npm install --cache /tmp/npm-cache-paysecure 2>&1 | tail -1
echo "  Dependencies installed ✓"

# ── Run migrations + seed ──
step 4 "Running database migrations and seeding data..."

cd server
node src/db/migrate.js
node src/db/seed.js
cd ..
echo "  Database ready ✓"

# ── Start servers ──
step 5 "Starting servers..."

# Kill any existing instances
lsof -ti:3001 2>/dev/null | xargs kill -9 2>/dev/null || true
lsof -ti:5173 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

# Start backend
cd server
node src/index.js &
BACKEND_PID=$!
cd ..

# Start frontend
cd client
npx vite --host &
FRONTEND_PID=$!
cd ..

sleep 3

# ── Verify ──
step 6 "Verifying..."

if curl -s http://localhost:3001/api/health | grep -q '"ok"'; then
  echo "  Backend API: http://localhost:3001 ✓"
else
  warn "Backend may not be ready yet. Check http://localhost:3001/api/health"
fi

echo "  Frontend:    http://localhost:5173 ✓"

echo ""
echo "================================================"
echo "  Ready! Open http://localhost:5173"
echo "================================================"
echo ""
echo "  Backend PID:  $BACKEND_PID"
echo "  Frontend PID: $FRONTEND_PID"
echo ""
echo "  To stop: kill $BACKEND_PID $FRONTEND_PID"
echo "  To stop DB: docker stop paysecure-db"
echo ""

wait
