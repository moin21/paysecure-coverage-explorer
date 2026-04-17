# GitHub — Repo Info & Workflow

## Repository
- **Owner**: [moin21](https://github.com/moin21)
- **Name**: `paysecure-coverage-explorer`
- **URL**: https://github.com/moin21/paysecure-coverage-explorer
- **Clone (HTTPS)**: `https://github.com/moin21/paysecure-coverage-explorer.git`
- **Clone (SSH)**: `git@github.com:moin21/paysecure-coverage-explorer.git`

## Author
- **Name**: Moin Asraf
- **Email**: mamoinuddin@gmail.com
- **Role**: Head of Integrations, Paysecure

## Branches

| Branch | Purpose |
|---|---|
| `main` | Protected production branch. Merges via PR only. |
| `dev` | Active development. New features branch off here. |
| `backup-v3-pre-revamp` | Snapshot before the v3 → v4 Selection Panel revamp + brand refresh. |
| `backup-v4` | Snapshot at v4 (paysecure.com 2026 brand alignment). |

## Tags

| Tag | What it marks |
|---|---|
| `v3-stable-pre-revamp` | Last stable before the 2026 brand refresh. Old purple, Inter font. |
| `v4-stable` | Current stable: new paysecure.com brand (purple `#5223BC`, DM Sans, country-card Selection Panel). |

## Rollback (emergency)
```bash
# restore all files to v4 stable
git checkout v4-stable -- .

# or restore a specific file
git checkout v4-stable -- client/src/components/SelectionPanel.jsx
```

## Workflow

### Day-to-day (new feature)
```bash
git checkout dev
git pull origin dev
git checkout -b feat/<short-description>
# …make changes…
git add -A
git commit -m "feat: <what & why>"
git push -u origin feat/<short-description>
# Open PR from feat/<x> → dev on GitHub
```

### Promoting dev → main (release)
```bash
# after dev is green and reviewed
git checkout main
git pull origin main
git merge --no-ff dev -m "release: v<n>"
git tag v<n>-stable
git push origin main --tags
```

### Updating data (new Excel drop)
```bash
git checkout dev
# replace Paysecure\ Integrations.xlsx in repo root
cd server && node src/db/seed.js && cd ..
git add "Paysecure Integrations.xlsx"
git commit -m "data: <month> coverage update"
git push
```

## Commit Message Conventions
- `feat:` — new user-facing feature
- `fix:` — bug fix
- `refactor:` — internal change, no behavior diff
- `data:` — PSP integrations Excel update
- `docs:` — README / PRD / SETUP / this file
- `chore:` — tooling, deps, CI
- `style:` — pure visual/CSS polish (no logic)

Example: `feat(ui): Selection Panel revamp + paysecure.com 2026 brand refresh`

## Protected Files — Never Commit
- `server/.env` (secrets) → tracked as `.env.example`
- `client/node_modules/` → tracked in `.gitignore`
- `server/node_modules/` → tracked in `.gitignore`
- `client/dist/` → build output

## CI / Checks (future)
Currently: local only. Before a push:
```bash
# build
cd client && npx vite build && cd ..

# tests
node --experimental-vm-modules node_modules/.bin/jest --forceExit
```
All 56 tests must pass. Build must succeed with no errors.

## Secrets / Tokens
None stored in repo. `server/.env` is gitignored; use `server/.env.example` as template.

Database credentials are dev-only defaults in `docker-compose.yml` — NOT for production.

## Issue / Discussion
File issues at: https://github.com/moin21/paysecure-coverage-explorer/issues
