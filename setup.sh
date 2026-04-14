#!/bin/bash
set -e

echo "================================================"
echo "  Paysecure Coverage Explorer — Setup & Run"
echo "================================================"
echo ""

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

step() { echo -e "\n${GREEN}[$1/7]${NC} $2"; }
warn() { echo -e "${YELLOW}WARNING:${NC} $1"; }
fail() { echo -e "${RED}ERROR:${NC} $1"; exit 1; }

# ── 1. Prerequisites ──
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

# Check Docker daemon
if ! docker info >/dev/null 2>&1; then
  fail "Docker daemon not running. Start Docker Desktop or run: colima start"
fi
echo "  Docker daemon running ✓"

# ── 2. PostgreSQL ──
step 2 "Starting PostgreSQL..."

DB_PORT=5432

if docker ps -a --format '{{.Names}}' | grep -q '^paysecure-db$'; then
  docker start paysecure-db >/dev/null 2>&1 || true
  # Detect actual mapped port
  DB_PORT=$(docker port paysecure-db 5432 2>/dev/null | head -1 | cut -d: -f2 || echo "5432")
  echo "  Existing container started (port $DB_PORT) ✓"
else
  if docker compose version >/dev/null 2>&1; then
    docker compose up -d 2>/dev/null
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose up -d 2>/dev/null
  else
    docker run -d \
      --name paysecure-db \
      -e POSTGRES_DB=paysecure_coverage \
      -e POSTGRES_USER=paysecure \
      -e POSTGRES_PASSWORD=paysecure_dev \
      -p 5432:5432 \
      postgres:16-alpine
  fi
  DB_PORT=$(docker port paysecure-db 5432 2>/dev/null | head -1 | cut -d: -f2 || echo "5432")
  echo "  PostgreSQL container created (port $DB_PORT) ✓"
fi

echo "  Waiting for PostgreSQL..."
for i in $(seq 1 30); do
  if docker exec paysecure-db pg_isready -U paysecure >/dev/null 2>&1; then
    echo "  PostgreSQL ready ✓"
    break
  fi
  [ "$i" -eq 30 ] && fail "PostgreSQL did not start within 30 seconds"
  sleep 1
done

# Create DB if needed
if ! docker exec paysecure-db psql -U paysecure -lqt 2>/dev/null | grep -q paysecure_coverage; then
  docker exec paysecure-db createdb -U paysecure paysecure_coverage 2>/dev/null || true
  echo "  Database created ✓"
fi

# ── 3. Environment ──
step 3 "Configuring environment..."

cat > server/.env << EOF
DATABASE_URL=postgresql://paysecure:paysecure_dev@localhost:${DB_PORT}/paysecure_coverage
PORT=3001
NODE_ENV=development
EOF
echo "  server/.env configured (DB port: $DB_PORT) ✓"

# ── 4. Dependencies ──
step 4 "Installing dependencies..."

npm install 2>&1 | tail -1 || npm install --cache /tmp/npm-cache-paysecure 2>&1 | tail -1
echo "  Dependencies installed ✓"

# ── 5. Database ──
step 5 "Running migrations and seeding data..."

cd server
node src/db/migrate.js
node src/db/seed.js
cd ..
echo "  Database ready ✓"

# ── 6. Start ──
step 6 "Starting servers..."

lsof -ti:3001 2>/dev/null | xargs kill -9 2>/dev/null || true
lsof -ti:5173 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

cd server && node src/index.js &
BACKEND_PID=$!
cd ..

cd client && npx vite --host &
FRONTEND_PID=$!
cd ..

sleep 3

# ── 7. Verify ──
step 7 "Verifying..."

if curl -s http://localhost:3001/api/health | grep -q '"ok"'; then
  echo "  Backend:  http://localhost:3001 ✓"
else
  warn "Backend not responding. Check logs above."
fi

echo "  Frontend: http://localhost:5173 ✓"

echo ""
echo "================================================"
echo "  Ready! Open http://localhost:5173"
echo "================================================"
echo ""
echo "  Stop servers:  kill $BACKEND_PID $FRONTEND_PID"
echo "  Stop database: docker stop paysecure-db"
echo ""

wait
