# Execution Plan (`PLAN.md`)

## M1 — Stable Core
**Goal:** Modular TypeScript/Vite/Vitest/ESLint project setup, fixed 60 Hz headless simulation loop, seeded RNG, object pooling, input system (keyboard + gamepad + remapping + deterministic replay), forgiving collision/physics (coyote time, jump buffer, variable jump, prone, drop-through, 8-way aim), smooth camera with look-ahead and integer scaling.
**Exit Condition:**
- `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` all pass.
- Unit tests verify physics, coyote time (6f), jump buffer (6f), swept bullet collision, object pool reuse, seeded RNG determinism, and save/load corruption recovery.

## M2 — Vertical Slice (Stage 1 & Boss 1 at Final Quality)
**Goal:** Complete Stage 1 (*Redline Metropolis*, horizontal run-and-gun) and Boss 1 (*Iron Colossus*, 3 phases) at final visual, audio, feel, and UI quality. Includes cohesive pixel-art sprite matrices, parallax backgrounds, chiptune BGM & SFX, hit-stop, screen shake, hit flash, muzzle flash, layered explosions, enemy knockback, all 5 weapons + Barrier/Rapid Fire pickups, flying pods, checkpoints, and Stage 1 HUD/menus.
**Exit Condition:**
- Headless completion test clears Stage 1 and Boss 1 deterministically.
- Rules tests (god mode off) verify damage, one-hit death, weapon loss (and retention on Easy), safe respawn with 2s invulnerability, continue, and game over.
- Browser visual verification confirms crisp integer-scaled art, smooth gameplay, and 0 console errors.

## M3 — Full Content (Stages 2 & 3, All 9 Enemies, All 3 Bosses)
**Goal:** Build all 9 behaviorally distinct enemy types (Runner, Sniper, Wall Turret, Rotating Cannon, Flyer, Grenadier, Ambusher, Shield Unit, Mounted Mini-Boss), Stage 2 (*Reactor Shaft Zero*, vertical climb + *Core Sentinel* boss), and Stage 3 (*Orbital Maglev Express*, high-speed auto-scroll train chase with overhead gantry hazards + *Valkyrie-X Dreadnought* boss). Add per-stage unique chiptune music and parallax themes.
**Exit Condition:**
- Headless completion run beats Stage 1 -> Stage 2 -> Stage 3 -> Ending/Credits with 0 softlocks.
- Every enemy type and boss phase is unit-tested and visually verified.

## M4 — Product (Co-op, Full Menus, Settings, Accessibility, Progression)
**Goal:** 2-player local co-op (shared screen, drop-in, separate lives/weapons, fair camera clamping), full screen flow (Title, Mode/Difficulty/Stage Select, How to Play, Pause, Settings, Stage Intro, Stage Clear with S/A/B/C medal, Continue/Game Over, Ending, Credits), persisted versioned settings (volumes, remappable keyboard/gamepad bindings, fullscreen, shake, flash reduction, colorblind-safe bullets, assist mode), local high-score table, auto-pause on focus loss, hidden cheat code, friendly error boundary.
**Exit Condition:**
- Automated tests cover 2P co-op drop-in/respawn, settings persistence & corruption recovery, high-score & stage unlock persistence, cheat code, and auto-pause.
- Browser screenshots verify all screens and co-op gameplay.

## M5 — Release (Balance, Performance, Independent QA, Packaging)
**Goal:** Balance pass per checkpoint, performance stress test (150+ entities, p99 <= 16.7ms), 30-minute headless soak test (108,000 ticks, no memory growth), independent QA agent review (fix all P0 and P1, retest), CI workflow (`.github/workflows/ci.yml`), `README.md`, `CHANGELOG.md`, `ASSETS.md`, deployment config (Vercel/Netlify/GitHub Pages ready, not deployed), clean-clone build verification, PR & merge to `main`, and live play verification.
**Exit Condition:**
- All 12 Definition of Done rows verified with empirical evidence; 0 open P0/P1 QA bugs; clean console; merged to `main` and verified live.
