# PRD: Paysecure Coverage Explorer

**Document Status:** v2.0 — Post-Implementation
**Owner:** Moin (Head of Integrations, Paysecure)
**Audience:** Engineering, Design, QA
**Last Updated:** April 14, 2026
**Git Commit (v1 baseline):** `986be17` — Full working app, 56 tests passing

---

## Table of Contents

1. [Overview](#1-overview)
2. [Resolved Decisions](#2-resolved-decisions)
3. [Target Users](#3-target-users)
4. [Scope](#4-scope)
5. [Brand & Design System](#5-brand--design-system)
6. [Functional Requirements](#6-functional-requirements)
7. [Data Architecture](#7-data-architecture)
8. [API Design](#8-api-design)
9. [Full Page UX Flow](#9-full-page-ux-flow)
10. [Technical Architecture](#10-technical-architecture)
11. [Security & Privacy](#11-security--privacy)
12. [Non-Functional Requirements](#12-non-functional-requirements)
13. [Launch Phases](#13-launch-phases)
14. [Success Metrics](#14-success-metrics)
15. [Out of Scope](#15-out-of-scope)
16. [Test Coverage](#16-test-coverage)

---

## 1. Overview

### 1.1 Purpose

A public-facing interactive web tool that lets merchants visually explore Paysecure's global PSP coverage and raise a coverage inquiry — without needing a sales call just to understand what's available.

### 1.2 Problem Statement

Merchants evaluating Paysecure today have no self-serve way to understand regional coverage or payment method availability. They either email a BD contact or wait for a demo. This creates friction, slows pipeline velocity, and undersells the breadth of Paysecure's integrations.

### 1.3 Goal

Replace that friction with a high-quality, self-serve exploration experience that:

- **Shows** coverage visually on a 3D interactive globe
- **Lets** merchants explore by region, country, and payment method
- **Converts** exploration intent into a structured inquiry, automatically

---

## 2. Resolved Decisions

| # | Decision | Resolution |
|---|---|---|
| D1 | Domain | IP-based for v1; migrate to `coverage.paysecure.net` post-launch |
| D2 | Form submission handling | DB storage only in v1 — no email, Slack, or CRM alerts |
| D3 | "Global" PSPs | Merged into every region — no separate "Global" section. Every region shows the full set of available methods including global ones |
| D4 | Brand kit | Confirmed from paysecure.net — dark navy background, purple primary, white text |
| D5 | Data source | Excel file (`Paysecure Integrations.xlsx`), read-only sync to PostgreSQL |
| D6 | PSP visibility | PSP names are **never exposed to the user** — not on hover, not in panels, not in forms, not in any API response |
| D7 | Data shown | Both `Live` and `Ready to go Live` entries where `Tested = Yes` |
| D8 | Status filter | Removed — no Live/Ready toggle. Both shown always. Status badge visible in globe tooltip only |
| D9 | Region grouping | 6 clean groups: Europe, LATAM, Africa, Asia Pacific, North America, Middle East. Raw DB regions mapped server-side |
| D10 | Compound methods | "Cards, interac, PIX" split into 3 separate methods at parse time |
| D11 | Selection model | Basket tracks `{region, country, countryCode, method, status}` — country-level granularity |

---

## 3. Target Users

| User | Context | Goal |
|---|---|---|
| Merchant (Commercial) | Evaluating PSP orchestrators | "Do you cover my markets?" |
| Merchant (Technical) | Pre-integration due diligence | "What methods are available in country X?" |
| BD / Sales (Internal) | Sharing coverage with a prospect | Use as a shareable leave-behind link |

---

## 4. Scope

### In Scope (v1 — Implemented)

- Interactive 3D globe with country-level coverage highlighting (5-tier purple color system)
- Three-column layout: Region tree (left) | Globe (center) | Selection basket (right)
- Region tree with expandable methods, expandable countries with per-country methods
- Search across regions, methods, and countries
- Globe hover tooltip showing all available methods per country
- Globe click popup for country-specific method selection
- Persistent selection basket with country-level tracking
- Merchant inquiry form with auto-population from exploration
- Excel file → PostgreSQL sync with compound method splitting
- Form submissions stored in PostgreSQL
- 56 automated tests (unit + integration + data validation)

### Out of Scope (v1)

- Authentication or merchant login
- CRM, Jira, or Slack integration
- Email or push notifications on form submit
- Pricing or volume tier data
- PSP logos or branding
- Multi-language support
- Any write operations to source data
- Real-time Google Sheets sync (manual Excel import for now)
- reCAPTCHA (placeholder, not wired)

---

## 5. Brand & Design System

Derived from [paysecure.net](https://paysecure.net).

### 5.1 Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `--bg-primary` | `#0A0A1A` | Page background, globe canvas |
| `--bg-card` | `#12122A` | Panels, glass-morphism base |
| `--brand-purple` | `#6B3FA0` | Primary CTA buttons, active selections |
| `--brand-purple-light` | `#9B6FD0` | Hover states, secondary accents, selected text |
| `--accent-white` | `#FFFFFF` | Headings, primary text |
| `--text-muted` | `#8888AA` | Secondary labels, placeholders |
| `--border` | `#2A2A4A` | Card borders, dividers |
| `--status-live` | `#22C55E` | "Live" status indicator |
| `--status-ready` | `#F59E0B` | "Ready to go Live" status indicator |

### 5.2 Globe Coverage Color Logic

| Coverage State | Color | Meaning |
|---|---|---|
| No coverage | `#1A1A2E` | Dark — nearly invisible on globe |
| Global PSP only | `#3D2A5E` | Faint purple — base-level coverage |
| 1–2 Regional PSPs | `#5B3D8A` | Light purple |
| 3–5 Regional PSPs | `#7B4DB8` | Mid purple |
| 6+ Regional PSPs | `#9B6FD0` | Full brand purple |

### 5.3 Globe Design — Stripe-Inspired Dot Matrix

**Pattern:** Sunflower spiral (golden angle) using Stripe's algorithm:
```js
phi = acos(-1 + (2 * i) / DOT_COUNT)
theta = sqrt(DOT_COUNT * PI) * phi
```

**Implementation:**
- 30,000 dots via `InstancedMesh` + `CircleGeometry(0.4, 5)` (single draw call)
- Each dot oriented with `lookAt(center)` — flat circles face outward
- Dark globe surface (`#060610`)
- Purple atmosphere glow (`#6B3FA0`, altitude 0.25)

**Dot Color Tiers:**
| State | Color | Size |
|---|---|---|
| Ocean | `#0d0d20` | 0.15 |
| Uncovered land | `#1E1E35` | 0.25 |
| Global PSP only | `#3D2A5E` | 0.35 |
| 1–2 Regional PSPs | `#5B3D8A` | 0.45 |
| 3–5 Regional PSPs | `#7B4DB8` | 0.5 |
| 6+ Regional PSPs | `#9B6FD0` | 0.55 |
| Selected country | `#d4b8ff` | 0.6 |

**Interactions:**
- **Hover:** Hovered country's dots brighten to `#c8a0ff`, all other dots dim to `#0a0a18` (spotlight effect)
- **Click:** Dots lock bright (`#d4b8ff`), popup card appears. Dismiss → dots restore to base colors
- **Fly-to:** Camera navigates to region/country from left panel triggers only
- **Rings:** White pulsing ring on selected country (radius 5, speed 3)
- **Auto-rotate:** Speed 0.4, pauses on interaction, resumes after 15s idle

### 5.4 Glass Morphism

Used on panels and cards:

- **Panel glass:** `background: rgba(18, 18, 42, 0.7); backdrop-filter: blur(20px); border: 1px solid rgba(107, 63, 160, 0.15)`
- **Card glass:** `background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.06)`
- **Card hover:** `background: rgba(255, 255, 255, 0.06); border-color: rgba(107, 63, 160, 0.3); box-shadow: 0 0 20px rgba(107, 63, 160, 0.1)`

### 5.4 Typography

Inter or system-ui fallback. Clean sans-serif, generous whitespace.

### 5.5 Animations

| Animation | Use | Duration |
|---|---|---|
| `fadeInUp` | Method cards entering | 0.3s + 50ms stagger per card |
| `scaleIn` | Popup cards | 0.2s ease-out |
| `slideIn` | Panel transitions | 0.3s ease-out |
| `pulseRing` | Selected country ring on globe | 2s infinite |
| Globe ring | White pulsing ring, radius 5, speed 3, repeat 1000ms | Continuous |

---

## 6. Functional Requirements

### 6.1 Globe

**Library:** `globe.gl` (built on Three.js)

| ID | Requirement | Status |
|---|---|---|
| G1 | Render a 3D interactive globe on page load | Done |
| G2 | Countries with coverage highlighted by 5-tier purple density | Done |
| G3 | Uncovered countries render in muted dark tone | Done |
| G4 | Hovering a country shows tooltip: flag, name, method count, **full method list with + icons** | Done |
| G5 | Clicking a country opens centered interactive popup with selectable methods | Done |
| G6 | Globe is rotatable, zoomable, auto-rotates on idle (resumes after 15s) | Done |
| G7 | Selected country shows white pulsing ring animation | Done |
| G8 | PSP names are never shown in any globe tooltip or popup | Done |
| G9 | Globe does NOT fly/rotate on country click (stays still for popup interaction) | Done |
| G10 | Globe flies to region/country only when triggered from left panel | Done |
| G11 | Country methods cached after first fetch to avoid redundant API calls | Done |
| G12 | Background: radial gradient from `#12122A` center to `#0A0A1A` edges | Done |
| G13 | Purple atmosphere glow (`#6B3FA0`, altitude 0.2) | Done |

### 6.2 Left Panel — Region & Method Explorer

Always visible on desktop (w-64). Contains the full coverage tree.

| ID | Requirement | Status |
|---|---|---|
| L1 | Search bar filters regions, methods, AND countries simultaneously | Done |
| L2 | Country search results show expandable methods per matched country | Done |
| L3 | Region tree: 6 regions (Europe, LATAM, Africa, Asia Pacific, North America, Middle East) | Done |
| L4 | Each region expandable: shows all methods (Global methods merged in) | Done |
| L5 | Clicking a method row toggles selection (full row clickable, not just icon) | Done |
| L6 | Selected methods show `✓`, unselected show `+` | Done |
| L7 | Each region has expandable country list | Done |
| L8 | Each country in the list is expandable: shows per-country methods, selectable | Done |
| L9 | Clicking a region header flies globe to that region | Done |
| L10 | Clicking a country flies globe to that country | Done |

### 6.3 Right Panel — Selection Basket

Always visible on desktop (w-64). Shows what the user has selected.

| ID | Requirement | Status |
|---|---|---|
| R1 | Empty state: instruction text with + icon | Done |
| R2 | Items grouped by country display name (e.g., "Brazil", "Europe") | Done |
| R3 | Each item: method name + removable (click full row to remove) | Done |
| R4 | Hover highlights red with × indicator | Done |
| R5 | Summary: "{N} methods from {M} selections" | Done |
| R6 | "Start Inquiry →" CTA button at bottom | Done |
| R7 | Region-level selections show region name as country (e.g., "Europe — Cards") | Done |
| R8 | Country-level selections show country name (e.g., "Brazil — PIX") | Done |

### 6.4 Merchant Inquiry Form

Accessible via:
- "Start Inquiry" button in header
- "Start Inquiry →" button in selection basket

| ID | Field | Type | Notes |
|---|---|---|---|
| Q1 | Company Name | Text | Required |
| Q2 | Your Name | Text | Required |
| Q3 | Work Email | Email | Required, validated |
| Q4 | Regions of Interest | Auto-derived | From basket item countries |
| Q5 | Payment Methods Required | Auto-derived | From basket item methods |
| Q6 | Estimated Monthly Volume | Dropdown | `<$10K` / `$10K–$100K` / `$100K–$500K` / `$500K+` |
| Q7 | Additional Notes | Textarea | Optional |
| Q8 | How did you hear about us? | Dropdown | Optional: Google Search, LinkedIn, Referral, Conference/Event, Industry Publication, Other |
| Q9 | GDPR Consent checkbox | Checkbox | Required before submit |

**Form Behaviour:**

- Inline validation, no page reload
- Glass morphism modal overlay
- Submit → success state: *"We'll review your requirements and get back within 1 business day."*
- Submission stored in `merchant_inquiries` table in PostgreSQL
- No email/Slack/CRM notification in v1

---

## 7. Data Architecture

### 7.1 Data Flow

```
Excel File (Paysecure Integrations.xlsx)
    ↓   [Manual seed: node src/db/seed.js]
  Excel Parser (Node.js)
    ↓   Filters: Live/Ready + Tested=Yes
    ↓   Splits compound methods ("Cards, interac, PIX" → 3 rows)
    ↓   Resolves regions → ISO country codes via region-map.json
  PostgreSQL DB (75 rows, 34 unique methods, 6 regions)
    ↓
  REST API (Node.js + Express)
    ↓   Strips psp_name, deduplicates, merges Global into regions
  Frontend (React — globe, panels, form)
```

### 7.2 Database Schema

#### Table: `psp_integrations`
Populated by seed script. Never written to by the UI.

```sql
CREATE TABLE psp_integrations (
  id              SERIAL PRIMARY KEY,
  psp_name        VARCHAR(100)   NOT NULL,   -- INTERNAL ONLY. Never in any API response.
  payment_method  VARCHAR(100)   NOT NULL,
  region          VARCHAR(100)   NOT NULL,
  countries       TEXT[]         NOT NULL,   -- ISO 3166-1 alpha-2 codes
  status          VARCHAR(50)    NOT NULL,   -- 'Live' | 'Ready to go Live'
  tested          BOOLEAN        NOT NULL,
  synced_at       TIMESTAMP      NOT NULL,
  created_at      TIMESTAMP      DEFAULT NOW()
);
```

#### Table: `merchant_inquiries`

```sql
CREATE TABLE merchant_inquiries (
  id                  SERIAL PRIMARY KEY,
  company_name        VARCHAR(200)  NOT NULL,
  contact_name        VARCHAR(200)  NOT NULL,
  email               VARCHAR(200)  NOT NULL,
  regions_of_interest TEXT[]        NOT NULL,
  payment_methods     TEXT[]        NOT NULL,
  monthly_volume      VARCHAR(50),
  notes               TEXT,
  referral_source     VARCHAR(100),
  submitted_at        TIMESTAMP     DEFAULT NOW()
);
```

#### Table: `sync_logs`

```sql
CREATE TABLE sync_logs (
  id           SERIAL PRIMARY KEY,
  synced_at    TIMESTAMP  DEFAULT NOW(),
  rows_synced  INTEGER,
  status       VARCHAR(20),
  error_msg    TEXT
);
```

### 7.3 Region → Country Mapping

Config file: `server/src/config/region-map.json`

Maps 25 region string variants (from Excel) to ISO 3166-1 alpha-2 country codes. Key mappings:

| Region (Excel) | ISO Codes |
|---|---|
| Europe, UK & Europe, UK Europe | GB, DE, FR, ES, IT, NL, PL + 23 more (30 total) |
| LATAM | BR, MX, AR, CO, PE, CL + 13 more (19 total) |
| African Countries: Kenya, Tanzania | KE, TZ |
| African Countries: Uganda, DRC, Zambia... | UG, CD, ZM, CM, BJ, CI, RW |
| Canada | CA |
| India | IN |
| Philippines | PH |
| UAE | AE |
| US / USA | US |
| Global | `*` (all countries) |

### 7.4 Region Group Mapping (API-level)

The `/api/coverage/grouped` endpoint maps raw DB regions to 6 clean groups:

| Clean Group | Raw DB Regions |
|---|---|
| Europe | Europe, UK & Europe, UK Europe |
| LATAM | LATAM, Brazil, Argentina, Mexico |
| Africa | All "African Countries:..." variants, Ghana |
| Asia Pacific | India, Philippines, Indonesia, South Korea, Australia |
| North America | Canada, US, USA |
| Middle East | UAE |

Global methods are merged into every group (not shown separately).

### 7.5 Data Normalization Rules

Applied during Excel parsing:

1. **Compound methods split**: "Cards, interac, PIX" → 3 separate rows
2. **Status normalization**: "ready to go Live" → "Ready to go Live", "live" → "Live"
3. **Method normalization**: Trim whitespace, collapse multiple spaces, replace non-breaking spaces
4. **Filtering**: Only rows where status is Live/Ready to go Live AND tested = Yes
5. **Deduplication at API level**: If a method is both Live and Ready in same context, prefer Live

---

## 8. API Design

All public endpoints strip `psp_name` before serialization.

| Endpoint | Method | Description | Auth |
|---|---|---|---|
| `GET /api/coverage/countries` | GET | `[{ countryCode, methodCount, hasLive, hasReady, providerCount }]` + global flags | None |
| `GET /api/coverage/grouped` | GET | Coverage grouped by 6 clean regions. Methods deduplicated, Global merged in. Returns `[{ region, methods[], countries[] }]` | None |
| `GET /api/coverage/:countryCode` | GET | `{ countryCode, methods: [{ method, status }] }` — deduplicated, Live preferred | None |
| `GET /api/coverage/methods` | GET | Distinct list of all payment method names | None |
| `GET /api/coverage/regions` | GET | Distinct list of all raw region names | None |
| `POST /api/inquiry` | POST | Submit merchant inquiry form | None |
| `GET /api/sync/status` | GET | `{ lastSync, rowCount, status }` | Internal |
| `GET /api/health` | GET | `{ status: "ok", timestamp }` | None |

---

## 9. Full Page UX Flow

### 9.1 Desktop Layout

```
┌──────────────────────────────────────────────────────────────────┐
│  [P] PAYSECURE  Coverage Explorer                [Start Inquiry] │
├───────────────┬──────────────────────────┬───────────────────────┤
│ LEFT (w-64)   │    CENTER (flex-1)       │ RIGHT (w-64)          │
│               │                          │                       │
│ 🔍 Search     │    3D GLOBE              │ YOUR SELECTION        │
│               │    (interactive)         │                       │
│ ▼ Europe      │                          │ Brazil                │
│   Cards    [+]│    Hover: tooltip with   │   PIX             [×] │
│   PIX      [+]│    all methods           │   Cards           [×] │
│   interac  [+]│                          │                       │
│   ...9 total  │    Click: centered       │ Europe                │
│   ▸ 30 countries│  popup card with       │   Open Banking    [×] │
│               │    selectable methods    │                       │
│ ▼ LATAM       │                          │ 3 methods, 2 sel.     │
│   Cards    [+]│                          │                       │
│   SPEI     [+]│                          │ [Start Inquiry →]     │
│   ...13 total │                          │                       │
│   ▸ 19 countries│                        │                       │
│               │                          │                       │
│ ▸ Africa      │                          │                       │
│ ▸ Asia Pacific│                          │                       │
│ ▸ N. America  │                          │                       │
│ ▸ Middle East │                          │                       │
├───────────────┴──────────────────────────┴───────────────────────┤
│  64 Countries  ·  34 Methods  ·  6 Regions                       │
└──────────────────────────────────────────────────────────────────┘
```

### 9.2 Interaction Flow

```
1. PAGE LOAD
   └── Globe renders with all covered countries highlighted by density
   └── Left panel shows 6 regions with methods

2. MERCHANT EXPLORES (Left Panel)
   └── Searches "Brazil" → country result with expandable methods
   └── Clicks region header → globe flies to that region
   └── Expands "19 countries" → sees country list
   └── Clicks country → methods load, globe flies there
   └── Clicks method row → added to basket (right panel)

3. MERCHANT EXPLORES (Globe)
   └── Hovers country → tooltip: flag, name, all methods with + icons
   └── Clicks country → centered popup card with methods
   └── Clicks method in popup → added to basket
   └── Clicks backdrop → popup closes

4. BASKET GROWS (Right Panel)
   └── Shows grouped by country: "Brazil — PIX", "Europe — Cards"
   └── Click any item to remove it
   └── "Start Inquiry →" button always visible

5. MERCHANT SUBMITS
   └── Form pre-filled with selected countries and methods
   └── Fills: Company, Name, Email, Volume, Notes
   └── Checks GDPR consent → Submits
   └── POST /api/inquiry → stored in PostgreSQL
   └── Success: "We'll review and respond within 1 business day"
```

### 9.3 Empty & Error States

| State | Behaviour |
|---|---|
| No selection yet | Right panel: "Click + on methods to build your inquiry" |
| Country with no coverage | Globe tooltip: "No coverage yet" |
| No search results | Left panel: filtered list empty |
| Globe popup no methods | "No coverage yet" text |
| Form field error | Inline field-level validation message |

---

## 10. Technical Architecture

### 10.1 Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React 19 + Vite 8 | SPA, fast build |
| Globe | `globe.gl` 2.45 | Three.js-based, GeoJSON polygon native |
| Styling | Tailwind CSS 4.2 + CSS variables | Brand token system + glass morphism |
| Backend | Node.js + Express 4.21 | Lightweight REST API, ES modules |
| Database | PostgreSQL 16 | Structured, queryable |
| Sync | Manual seed script | Excel → PostgreSQL via `xlsx` library |
| Hosting (v1) | Docker + local dev | PostgreSQL via Docker |
| Testing | Jest 29 | ESM support, 56 tests |

### 10.2 Monorepo Structure

```
coverage-paysecure/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Globe.jsx       # 3D globe with hover/click
│   │   │   ├── LeftPanel.jsx   # Region tree, search, methods
│   │   │   ├── SelectionPanel.jsx  # Right basket
│   │   │   ├── InquiryForm.jsx # Modal form
│   │   │   ├── Header.jsx      # Branding + CTA
│   │   │   └── Stats.jsx       # Bottom stats bar
│   │   ├── lib/
│   │   │   ├── api.js          # API client (6 functions)
│   │   │   └── constants.js    # Colors, region groups, country names, coordinates
│   │   └── index.css           # Design tokens, glass-morphism, animations
│   └── vite.config.js          # Proxy + Tailwind plugin
├── server/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── coverage.js     # 6 endpoints
│   │   │   ├── inquiry.js      # Form submission
│   │   │   └── sync.js         # Sync status
│   │   ├── db/
│   │   │   ├── pool.js         # PostgreSQL connection
│   │   │   ├── migrate.js      # Schema creation
│   │   │   └── seed.js         # Excel → DB import
│   │   ├── services/
│   │   │   └── excel-parser.js # Parsing + normalization
│   │   └── config/
│   │       └── region-map.json # Region → ISO code mapping
│   └── .env                    # DATABASE_URL, PORT
├── docker-compose.yml          # PostgreSQL 16
└── package.json                # Workspace root
```

---

## 11. Security & Privacy

| Concern | Handling |
|---|---|
| PSP name exposure | Stripped at API controller layer; never serialized to any public response |
| GDPR compliance | Consent checkbox required on form before submission |
| Form spam | reCAPTCHA v3 placeholder (not wired in v1) |
| Database credentials | Environment variables only; never hardcoded |
| SQL injection | Parameterized queries only; no raw string interpolation |

---

## 12. Non-Functional Requirements

| ID | Requirement | Target |
|---|---|---|
| N1 | Page load time | < 2.5s on standard broadband |
| N2 | Globe render time | < 1s from page load |
| N3 | Form submission response | < 500ms |
| N4 | Browser support | Chrome, Firefox, Safari, Edge — latest 2 versions |
| N5 | Accessibility | WCAG 2.1 AA for all form elements and navigation |

---

## 13. Launch Phases

| Phase | Deliverables | Status |
|---|---|---|
| **Phase 0 — Data** | DB schema, Excel sync script, region-map, seed | Done |
| **Phase 1 — API** | Express routes, all coverage + inquiry endpoints | Done |
| **Phase 2 — Globe** | globe.gl rendering, color tiers, hover/click, fly-to, rings | Done |
| **Phase 3 — Explore** | Left panel: region tree, search, country expansion, method selection | Done |
| **Phase 4 — Convert** | Selection basket, inquiry form, form submission | Done |
| **Phase 5 — Polish** | Glass morphism, animations, layout refinement | Done |
| **Phase 6 — Launch** | Deploy, domain, smoke test, analytics | Pending |

---

## 14. Success Metrics

To be measured 30 days post-launch:

| Metric | Target |
|---|---|
| Unique visitors | Baseline established |
| Globe interaction rate (hover or click) | > 60% of visitors |
| Inquiry form submissions | ≥ 10 qualified leads |
| Average time on page | > 90 seconds |
| Form completion rate (opens → submits) | > 40% |

---

## 15. Out of Scope (Confirmed)

- PSP name visible anywhere to any user
- CRM / Jira / Slack / email integration (v1)
- Merchant authentication or login
- Real-time Google Sheets sync (manual Excel import)
- Pricing, fee, or volume tier information
- PSP logos or provider branding
- Multi-language or localisation support
- reCAPTCHA live integration (placeholder only)
- Mobile-optimized layout (desktop-first in v1)

---

## 16. Test Coverage

**56 tests across 3 suites, all passing.**

### Excel Parser Tests (18 tests)
- Method normalization (trim, collapse spaces, null handling)
- Status normalization (Live, Ready to go Live, invalid rejection)
- Region resolution (known regions, Global wildcard, African sub-regions, unknown, null)
- Full file parsing (row count, required fields, untested filtering, status filtering, compound method splitting)

### API Integration Tests (19 tests)
- Health check
- Countries endpoint (list, PSP name leak check, field validation, region filter)
- Grouped endpoint (structure, region order, Europe country count)
- Methods and regions endpoints
- Country detail (Brazil methods, deduplication, Live-first sorting, unknown country)
- Sync status
- Inquiry submission (valid 201, missing fields 400, no GDPR 400, invalid email 400)

### Constants Tests (19 tests)
- Region groups (7 groups, raw variants, Africa sub-regions)
- Reverse region mapping
- Country names (50+ countries, known mappings, ISO format)
- Country centers (all countries have coords, valid lat/lng ranges)
- Region centers (all groups have fly-to coords)
- Color tier logic
- Flag emoji generation

---

*PRD owned by Moin — Head of Integrations, Paysecure. Questions → [integrations@paysecure.net](mailto:integrations@paysecure.net)*
