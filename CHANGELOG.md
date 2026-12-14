# Changelog

## [1.0.0] — 2026-12-15
### Added
- **Original Identity:** Rebranded completely to **IRON VANGUARD — Operation: Red Horizon**, removing all legacy franchise references.
- **3 Complete Stages & 3 Multi-Phase Bosses:**
  - Stage 1: *Redline Metropolis* (Horizontal run-and-gun) vs **Iron Colossus** (3 phases).
  - Stage 2: *Reactor Shaft Zero* (Vertical climb with telegraphed plasma vents) vs **Core Sentinel** (3 phases).
  - Stage 3: *Orbital Maglev Express* (High-speed auto-scroll train chase with duck-under overhead gantries) vs **Valkyrie-X Dreadnought** (3 phases).
- **5 Tactical Weapons + 2 Timed Pickups:** Rifle (`R`), Machine Gun (`M`), Spread (`S`), Piercing Laser (`L`), Homing (`H`), plus Barrier (`B`) and Rapid Fire (`RF`) dropped by flying pods and capsules.
- **9 Distinct Enemy Archetypes:** Runner, Sniper, Wall Turret, Rotating Cannon, Flyer, Grenadier, Ambusher, Shield Unit, and Mounted Mini-Boss — all with on-screen firing guards and visual/audio attack telegraphs.
- **Responsive Run-and-Gun Feel:** 6-frame coyote time, 6-frame jump buffer, variable jump height, somersault jump, prone stance, drop-through platforms, 8-way aiming, hit-stop, screen shake, hit flash, layered explosions, and forgiving hurtboxes.
- **2-Player Local Co-op:** Drop-in anytime, independent lives/weapons, fair camera clamping and vertical rescue.
- **Complete Arcade UX & Accessibility:** Title, Mode/Difficulty/Stage Select, How to Play, Settings, Stage Intro, Pause, Stage Clear (S/A/B/C medals), Continue, Game Over, Ending, Credits, local High-Score table, hidden cheat code, auto-pause on focus loss, friendly error screen, keyboard & gamepad remapping, gamepad hot-plug, screen shake/flash reduction, colorblind-safe bullets, assist options, and versioned corruption-recovering `localStorage` persistence.
- **Engineering & QA:** Decoupled fixed 60 Hz headless TypeScript simulation, seeded RNG (`Mulberry32`), deterministic input replay, object pooling, swept anti-tunneling collision, Vite build, ESLint, Vitest unit/rules/campaign/stress/30-min soak tests, and GitHub Actions CI.
