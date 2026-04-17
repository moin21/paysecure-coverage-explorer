 # Paysecure Coverage Explorer — Setup Guide

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Comes with Node.js |
| Docker | Any | https://docker.com |

Docker Desktop (Mac/Windows) or Colima (Mac CLI) must be **running** before setup.

---

## Quick Start (One Command)

```bash
./setup.sh
```

This single script does everything:
1. Checks prerequisites
2. Starts PostgreSQL in Docker
3. Auto-detects DB port and generates `server/.env`
4. Installs all dependencies
5. Runs database migrations and seeds data from Excel
6. Starts backend (port 3001) and frontend (port 5173)
7. Verifies everything is running

Open **http://localhost:5173** when it says "Ready".

---

## Manual Setup (Step by Step)

If `setup.sh` doesn't work on your machine, follow these steps:

### 1. Start PostgreSQL

```bash
docker run -d \
  --name paysecure-db \
  -e POSTGRES_DB=paysecure_coverage \
  -e POSTGRES_USER=paysecure \
  -e POSTGRES_PASSWORD=paysecure_dev \
  -p 5432:5432 \
  postgres:16-alpine
```

### 2. Create Environment File

```bash
cp server/.env.example server/.env
```

If your Docker maps to a different port (e.g., 5433), edit `server/.env`:
```
DATABASE_URL=postgresql://paysecure:paysecure_dev@localhost:5433/paysecure_coverage
```

### 3. Install Dependencies

```bash
npm install
```

If you get permission errors:
```bash
npm install --cache /tmp/npm-cache-fix
```

### 4. Run Migrations and Seed Data

```bash
cd server
node src/db/migrate.js
node src/db/seed.js
cd ..
```

### 5. Start Servers

Terminal 1 — Backend:
```bash
cd server
node src/index.js
```

Terminal 2 — Frontend:
```bash
cd client
npx vite --host
```

### 6. Open

http://localhost:5173

---

## Stopping

```bash
# Stop servers (use PIDs shown on startup, or):
lsof -ti:3001 | xargs kill
lsof -ti:5173 | xargs kill

# Stop database
docker stop paysecure-db
```

---

## Restarting After Reboot

```bash
./setup.sh
```

The script detects the existing container and reuses it — no data loss.

---

## Project Structure

```
coverage-paysecure/
├── setup.sh                    # One-command setup + run
├── docker-compose.yml          # PostgreSQL config
├── package.json                # Monorepo workspace root
├── Paysecure Integrations.xlsx # Source data (Excel)
├── paysecure-coverage-explorer-prd.md
│
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx             # 3-column layout, state management
│   │   ├── components/
│   │   │   ├── Globe.jsx       # 3D dot globe (globe.gl + Three.js)
│   │   │   ├── LeftPanel.jsx   # Region tree, search, methods
│   │   │   ├── SelectionPanel.jsx  # Right basket
│   │   │   ├── InquiryForm.jsx # Modal form
│   │   │   ├── Header.jsx      # Paysecure logo
│   │   │   └── Stats.jsx       # Bottom stats bar
│   │   ├── lib/
│   │   │   ├── api.js          # API client
│   │   │   └── constants.js    # Colors, regions, country data
│   │   └── index.css           # Design system
│   └── vite.config.js
│
├── server/                     # Node.js + Express backend
│   ├── .env.example            # Environment template
│   ├── src/
│   │   ├── index.js            # Express app entry
│   │   ├── routes/
│   │   │   ├── coverage.js     # Coverage API endpoints
│   │   │   ├── inquiry.js      # Form submission
│   │   │   └── sync.js         # Sync status
│   │   ├── db/
│   │   │   ├── pool.js         # PostgreSQL connection
│   │   │   ├── migrate.js      # Schema creation
│   │   │   └── seed.js         # Excel → DB import
│   │   ├── services/
│   │   │   └── excel-parser.js # Data normalization
│   │   └── config/
│   │       └── region-map.json # Region → country mapping
│   └── package.json
```

---

## Ports

| Service | Port | URL |
|---|---|---|
| Frontend (Vite) | 5173 | http://localhost:5173 |
| Backend (Express) | 3001 | http://localhost:3001 |
| PostgreSQL | 5432 | localhost:5432 |

---

## Updating Data

When you receive a new `Paysecure Integrations.xlsx`:

1. Replace the file in the project root
2. Re-seed:
```bash
cd server
node src/db/seed.js
```

---

## Running Tests

```bash
node --experimental-vm-modules node_modules/.bin/jest --forceExit
```

56 tests across 3 suites (Excel parser, API, constants).

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Docker daemon not running` | Start Docker Desktop or run `colima start` |
| `ECONNREFUSED :5432` | Check DB port: `docker port paysecure-db 5432`, update `server/.env` |
| `npm permission error` | Run `npm install --cache /tmp/npm-cache-fix` |
| `Globe not loading` | Check browser console. Ensure backend is running: `curl localhost:3001/api/health` |
| `500 errors on API` | Database likely not running. Run `docker start paysecure-db` then restart backend |
