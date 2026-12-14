# Project Progress (`PROGRESS.md`)

## Done
- **Phase 0 (Audit):** Audited baseline commit `d3a3e92`, ran baseline game in browser (`http://127.0.0.1:4173/`), captured baseline screenshots, created branch `feat/iron-vanguard-release`, wrote `AUDIT.md`, `DECISIONS.md`, and `PLAN.md`.

## In Progress
- **M1 (Stable Core):** Setting up Vite + TypeScript + Vitest + ESLint, headless fixed-timestep simulation engine, seeded RNG, object pools, input/remapping/replay, and core physics/collision.

## Next
- **M2 (Vertical Slice):** Stage 1 (*Redline Metropolis*), Boss 1 (*Iron Colossus*), full pixel-art sprite renderer, chiptune Web Audio engine, weapons & pickups, game feel.
- **M3 (Content):** Stages 2 & 3, all 9 enemy types, Bosses 2 & 3.
- **M4 (Product):** 2P co-op, all menus, settings, accessibility, persistence, cheat code.
- **M5 (Release):** Stress/soak tests, balance pass, independent QA, CI & docs, PR/merge & live playtest.

## Known Issues
- Baseline contains Konami / Contra III branding (`index.html`, `README.md`) — will be completely replaced in M1/M2.
