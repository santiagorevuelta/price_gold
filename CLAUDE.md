> [!note] Cerebro (Obsidian)
> Antes de trabajar, lee la nota viva de este proyecto: `/Users/santirev/Proyect/obsidian/Proyectos/Golds.md`
> (stack, arquitectura, comandos, endpoints, deploy). Índice del workspace: `/Users/santirev/Proyect/obsidian/🧠 Cerebro.md`.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server on port 3000
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

No test suite is configured.

## Architecture

**Stack:** Next.js 15 (App Router) + React 19 + TypeScript + Firebase + Playwright

**Purpose:** Real-time gold price tracker for Colombian gold traders. Shows live gold prices (USD/COP), USD/COP exchange rate, and a configurable calculation table for pricing by gram/karat.

### Key Files

- `src/app/Formulario.tsx` — Main client component (~833 lines). Contains all UI, state, polling logic, and Firebase sync.
- `src/app/firebase.ts` — Firebase initialization (Firestore + anonymous auth).
- `src/app/Presence.tsx` — Heartbeat-based user presence tracking via Firebase.
- `src/app/api.ts` — Client-side API wrapper for gold/USD price endpoints.
- `pages/api/getGold.ts` — API route: fetches gold price from goldprice.org (COP). Caches 60s.
- `pages/api/getUsd.ts` — API route: scrapes USD/COP rate from Banco de Bogotá using Playwright.

### Data Flow

1. `Formulario.tsx` polls `/api/getGold` and `/api/getUsd` on a 15–60s backoff interval.
2. Gold price also fetched directly from Kitco GraphQL on the client.
3. Prices are converted and merged into a dynamic calculation table.
4. Firebase Firestore (`config/dataForm`) syncs shared config (account type, cash factor, extra factor) across devices.
5. `logs` collection stores the 10 most recent activity entries; `presence` tracks active users.

### External Data Sources

| Source | What | How |
|--------|------|-----|
| Kitco.com | Gold bid (USD) | GraphQL API, client-side |
| goldprice.org | Gold/silver (COP) | REST API via `/api/getGold` |
| Banco de Bogotá | USD/COP rate | Playwright scraping via `/api/getUsd` |

### State Persistence

- **localStorage** — persists form values across sessions (throttled writes).
- **Firebase Firestore** — syncs shared config across devices in real time.

### Deployment

Deployed to VPS `31.97.146.100` as a Docker container via `registry.revpos.app/gmt`. Run `../deploy-gmt.sh` from workspace root. Docker multi-stage build — Playwright binaries are included in the final image for the USD scraper.

`next.config.ts` has `ignoreBuildErrors: true` — TypeScript build errors do not block production builds.
