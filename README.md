# PropertyNeer Bangladesh — Frontend Prototype

Interactive, bilingual (English / বাংলা) Next.js prototype of the PropertyNeer marketplace and its 30 role dashboards, with realistic Bangladesh mock data for demos and UAT.

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # strict TypeScript
npm run build        # production build
npm start            # serve the production build
```

Node 18.18+ (Node 22 recommended). No backend, API keys or network services are needed: all data, payments, verification and integrations are simulated in the browser and stored in `localStorage` (use **Reset demo data** in the workspace top bar).

## Where to start

| URL | What |
|---|---|
| `/` | Marketplace home |
| `/search` | Search with filters, unit switcher, list/map |
| `/listings/PNB-L-26-1004` | Listing detail, verification drawer, enquiry/visit booking |
| `/workspace` | Role workspace (switch persona in the top bar) |
| `/workspace/new-listing` | Listing wizard |
| `/matching` | Land ↔ developer JV matching |
| `/pricing` → `/checkout` | B2B plans and gateway sandbox |
| `/partners` | Professional directory and EMI calculator |
| `/scope` | Release boundaries, SRS reconciliation, verification meanings |
| `/uat` | UAT-001…012 runner |

## Structure

```
app/
  (public)/            marketplace, listing detail, matching, pricing, checkout, partners, scope, uat
  workspace/           RBAC shell, /[dash] for all 30 dashboards, /new-listing wizard
components/
  ui.tsx charts.tsx    accessible UI kit and SVG charts
  marketplace.tsx      listing card, map, enquiry/report modals, verification drawer, unit converter
  workspace/Shell.tsx  sidebar, top bar (persona, language, clock, notifications), access denied
  dashboards/          customer, partner, admin, management, technical (+ index registry, shared)
  workflows/           ListingWizard, CrmPipeline
lib/
  store.tsx            client store and domain actions (audit, RBAC checks, billing, moderation…)
  mock-data.ts         Bangladesh seed data
  dashboards.ts        30 dashboard definitions and 31 personas
  i18n.ts units.ts format.ts search.ts types.ts
```

See `../docs/COVERAGE_MAP.md` for the SRS → route/component map and `../docs/DEMO_WALKTHROUGH.md` for the demo script and UAT steps.

## Connecting the real backend later

`lib/store.tsx` is the single seam: each `api.*` method corresponds to one backend endpoint (e.g. `submitListing` → `POST /listings/{id}/submit`, `gatewayCallback` → payment webhook). Replace the method bodies with fetch calls to the Django API (`NEXT_PUBLIC_API_BASE_URL`) and keep the components unchanged.
