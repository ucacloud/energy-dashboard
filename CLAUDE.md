# CLAUDE.md

Project brief for Claude Code sessions working in this repo.

## Project

Angular 19 energy-dashboard (repo ucacloud/energy-dashboard), with an
Express backend in /backend deployed on Render and the frontend on Vercel.

## Goal

Portfolio project for SPP (Southwest Power Pool) analyst roles. It should
look like a realistic, professional RTO operations tool, not a hobby site,
and double as a learning environment for market concepts.

## Vision

- "Learn mode" toggle in the header. Off = clean dashboard. On = learning layer.
- Hover tooltips on terms (LMP, MCC, MLC, DA vs RT, TCR).
- Click a row or chart point to open a side panel with an explanation.
- A "Check your understanding" quiz card per page.
- Explanations cite the relevant SPP protocol/business practice.
- Style: dense, quiet, sans-serif, right-aligned numbers, status badges,
  "last updated" and "sample data" labels. Use our own branding, not SPP's.

## Current state

Pages are Prices, Settlements, LMP Breakdown, LMP Comparison (the only real
chart), Compliance Checker. Data is hardcoded/mock. Prices use ERCOT-style
node names and are dated May 2025. The README is Angular boilerplate.

## Work order

1. Shell and design system (layout, fonts, tables, cards, Learn toggle).
2. Prices and LMP Breakdown with real SPP public data (backend fetches the
   portal.spp.org file-browser CSVs, caches ~5 min, falls back to sample data).
3. LMP Comparison, then Settlements as a labeled sample statement.
4. ~~Decide whether to keep the Compliance Checker.~~ Removed 2026-12-13 (it was
   for a compliance-role interview, fake data, not relevant to Markets).

## Cleanup

Delete the committed backend/output/json report files and gitignore them,
centralize the API base URL in an environment config, write a real README.

## How to work

Work one step at a time and show Michael before moving on. Ask before large
code or config changes. Don't push or open PRs without asking.

## Design system (step 1, done)

- Brand: "Energy Market Learning Tool". System font stack (Segoe UI on Windows). Michael rejected Montserrat and monospace; keep fonts plain.
- Tokens and global classes live in `src/styles.css`: `.page`, `.grid-2/3`,
  `.card` (+ `-header/-title/-body/-footer`), `.table` in `.table-wrap`,
  `.num` for right-aligned tabular numbers, `.badge--ok/warn/bad/info/accent`,
  `.btn`, `.btn--primary`, `.state`, `.skeleton-row`.
- Every page starts with `<app-page-header>` (`src/app/shared/`), passing
  `[updated]` (data timestamp) and `[sample]="true"` until data is live.
- Learn mode (`src/app/learn/`): `LearnModeService` (signal, persisted in
  localStorage), glossary in `glossary.ts`, `<app-term key="MCC">` for
  tooltips + side panel, `<app-quiz-card [questions]>` per page (renders only
  when Learn mode is on). Glossary `ref` cites the SPP Market Protocols by
  topic; add section-level citations as content is built out.
- Market clock and times are Central Prevailing Time (America/Chicago).

## Live data (steps 2-3)

- Backend `backend/spp/rt-lmp.js` pulls SPP's public RTBM LMP by settlement
  location "latestInterval" CSV from portal.spp.org, caches 5 min, serves the
  last good snapshot as `stale` on failure, else `backend/data/sample-rtbm-lmp-sl.csv`
  as `sample`. Endpoint: `GET /api/lmp/latest`.
- Frontend `LiveLmpService` (src/app/services) polls it every 5 min; Prices
  and LMP Breakdown both use it. Page header shows Live / Delayed / Sample.
- API base URL lives in `src/environments/` (prod = Render URL, dev = `/api`
  proxied to localhost:3001). Local dev: `npm start` in /backend + `ng serve`.
- Claude's cloud sandbox can't reach portal.spp.org; verify live data on
  Michael's PC or on Render.
- DA vs RT: `backend/spp/da-rt.js` streams SPP's daily DA-LMP-SL and
  RTBM-LMP-DAILY-SL files for one operating day, reduces to hourly per
  location (RT = mean of 5-min), caches. `GET /api/lmp/da-rt?date=&location=`.
  Default day = latest day with an RT daily file (about 5 days back). Sample
  fallback if SPP is unreachable. The RT file is ~50 MB and takes 30+ s, so the
  server loads the latest day at startup, and `&partial=1` returns Day-Ahead
  first with `rtPending: true`; the page polls until Real-Time is ready.
- Settlements: fictional sample statement in `backend/data/sample-statement.json`,
  served at `GET /api/settlements/statement`. Always labeled sample.

## Orientation (Michael felt lost after the redesign)

- Overview is now "Start here": live "market right now" summary, a 5-step
  "day on the markets desk" walkthrough linking each page, and key terms.
- Every page has `<app-page-guide key="...">` (content in
  `src/app/learn/page-guides.ts`): what you're looking at, what an analyst
  checks, try this. Collapsible, state in localStorage. Keep explanations
  plain-English; Michael wants the "sitting at the SPP desk" feel.
