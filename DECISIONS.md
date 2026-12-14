# Architecture & Engineering Decisions (`DECISIONS.md`)

## 1. Original Identity: *IRON VANGUARD*
- **Decision:** Rebrand the game to **IRON VANGUARD** (*Operation: Red Horizon*), removing all *Contra III* / *Konami* references from code, UI, and documentation.
- **Why:** The spec requires an original spiritual successor with zero Konami branding, names, or assets.
- **Rejected:** Keeping the repo's existing *Contra III* title or using generic placeholder names.

## 2. Stack Evolution: Vite + TypeScript + Vitest + ESLint (Zero Runtime Dependencies)
- **Decision:** Keep the existing HTML5 Canvas 2D (`384x216`) + Web Audio API runtime stack, and modularize the codebase with TypeScript (`strict: true`), Vite (dev/build), Vitest (headless unit/rules/completion/soak tests), and ESLint.
- **Why:** The audit showed the single 2,058-line `index.html` cannot meet requirements for headless simulation, deterministic replay, modular data files, type checking, linting, one-command CI, or release-mode debug stripping. Vite + TypeScript produces a tiny zero-runtime-dependency static web bundle.
- **Rejected:** Adding heavy game engines (Phaser, PixiJS, Three.js) which bloat load time and diverge from the existing Canvas 2D stack; or staying in a single untyped HTML file.

## 3. Decoupled Headless Simulation + Deterministic Seeded RNG
- **Decision:** Place all simulation state, physics, AI, boss state machines, collision, and scoring inside `src/sim/` with zero DOM/Canvas/Audio imports. Use a seeded `Mulberry32` PRNG and frame-indexed `InputFrame` structs.
- **Why:** Enables 60 Hz fixed-timestep determinism, input replay verification, fast headless Vitest runs (including full Stage 1–3 completion runs and 30-minute soak tests in seconds), and clean separation of concerns.
- **Rejected:** Keeping simulation coupled to `window`, `document`, and `CanvasRenderingContext2D`.

## 4. Integer Canvas Scaling & Cohesive 16-Color Pixel-Art Palette
- **Decision:** Maintain logical resolution `384x216` with JavaScript-computed integer CSS scaling (`1x`, `2x`, `3x`, ... fitting viewport) and black letterboxing, plus pixel-matrix sprite templates rendered to offscreen caches.
- **Why:** Guarantees razor-sharp pixels at any window size without fractional distortion, eliminates placeholder rectangles, and supports colorblind-safe bullet palette swaps cleanly.
- **Rejected:** Fractional CSS `min(94vw, ...)` scaling and ad-hoc `fillRect` box art.

## 5. Weapon Roster & Balance Philosophy
- **Decision:** 5 weapons — Rifle (`R`), Machine Gun (`M`), Spread (`S`), Laser (`L`), Homing (`H`) — plus timed pickups Barrier (`B`, 8s shield) and Rapid Fire (`RF`, 10s +40% fire rate). Dropped by flying weapon pods and destructible capsules.
- **Why:** Each weapon has a clear tactical role: Rifle (baseline), Machine Gun (sustained single-target stream), Spread (wide 5-pellet coverage, lower per-pellet damage), Laser (high-damage piercing beam, slow fire rate, bypasses shields), Homing (auto-tracking for agile/vertical/train targets, moderate DPS). No single weapon trivializes every boss.
- **Rejected:** Keeping only 4 weapons or letting Spread/Laser melt every boss unchecked.

## 6. Hidden Cheat Code
- **Decision:** Original title-screen sequence `Up, Down, Up, Down, Left, Right` (arrow keys / WASD / D-pad) grants **Vanguard Protocol (+10 starting lives)** with audio chime and visual badge.
- **Why:** Fulfills the spec's original hidden cheat code requirement without copying the Konami Code.
- **Rejected:** Using the Konami Code.
