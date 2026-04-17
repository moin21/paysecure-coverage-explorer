# Paysecure Coverage Explorer

Interactive 3D globe + search UI that lets merchants explore Paysecure's PSP coverage by region, country, and payment method — and raise a structured inquiry without a sales call.

**Docs:** [`paysecure-coverage-explorer-prd.md`](./paysecure-coverage-explorer-prd.md) · [`SETUP.md`](./SETUP.md) · [`GITHUB.md`](./GITHUB.md)

## Quick start

```bash
./setup.sh
```

Opens at http://localhost:5173. See [`SETUP.md`](./SETUP.md) for details.

## Stack

- **Frontend** — React 19 + Vite + Tailwind 4 + globe.gl (Three.js) + DM Sans
- **Backend** — Node.js + Express + PostgreSQL 16 (via Docker)
- **Tests** — 56 tests (Jest): Excel parser, API, constants

## Key features

- 3D dot globe (Stripe-inspired) — 18k points, zero-lag hover glow
- Region tree with expandable per-country methods
- Country cards + method pills with region-tinted accents
- Live-updating inquiry basket grouped by country
- Daily-refreshable Excel → PostgreSQL sync
