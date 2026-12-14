# Project Progress (`PROGRESS.md`)

## Done
- **Phase 0 (Audit):** Audited baseline `d3a3e92`, ran baseline in browser, created branch `feat/iron-vanguard-release`, wrote `AUDIT.md`, `DECISIONS.md`, `PLAN.md`.
- **M1 (Stable Core):** Vite + TypeScript + Vitest + ESLint + Prettier, fixed 60 Hz headless simulation, `SeededRng`, `ObjectPool`, swept anti-tunneling collision, versioned `SaveManager` with corruption recovery (`90707a5`).
- **M2 (Vertical Slice):** Stage 1 (*Redline Metropolis*) + Boss 1 (*Iron Colossus*, 3 phases), original procedural pixel-art renderer, original Web Audio chiptune engine, IRON VANGUARD UI shell, browser visual verification passed (`a625a61`).
- **M3 & M4 (Full Content & Product):** Stage 2 (*Reactor Shaft Zero*, vertical climb + *Core Sentinel*), Stage 3 (*Orbital Maglev Express*, auto-scroll train chase + *Valkyrie-X Dreadnought*), all 9 enemy types, 2P local co-op drop-in & fair rescue, full screen flow, keyboard & gamepad remapping for P1 & P2, accessibility toggles, hidden cheat code (`2b502f2`).
- **M5 (Release & Independent QA):** CI workflow (`.github/workflows/ci.yml`), `README.md`, `CHANGELOG.md`, `ASSETS.md`, `vercel.json`, 150+ entity stress test & 30-minute (108,000-tick) soak test, independent QA review (`vtthanh-reviewer`) with all P0/P1/P2 findings resolved and regression-tested (21/21 tests passing, 5/5 checks green).

## In Progress
- Push branch over SSH, open PR, merge into `main`, and playtest the merged `main` build live in browser.

## Known Issues
- None open (0 P0, 0 P1).
