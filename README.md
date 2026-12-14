# IRON VANGUARD — Operation: Red Horizon

An original, production-ready 2D retro run-and-gun action game built with TypeScript, HTML5 Canvas 2D (`384×216` integer-scaled pixel art), and procedural Web Audio API chiptune synthesis — zero runtime dependencies.

## Features
- **3 Distinct Stages & 3 Multi-Phase Bosses:**
  - **Stage 01 — Redline Metropolis:** Classic horizontal run-and-gun across an occupied highway skyline vs **Iron Colossus**.
  - **Stage 02 — Reactor Shaft Zero:** Vertical climb up a pulsing plasma core shaft with telegraphed steam vents vs **Core Sentinel**.
  - **Stage 03 — Orbital Maglev Express:** High-speed auto-scrolling armored train roof chase with duck-under gantry hazards vs **Valkyrie-X Dreadnought**.
- **5 Weapons + Timed Pickups:** Rifle (`R`), Machine Gun (`M`), Spread (`S`), Piercing Laser (`L`), and Homing (`H`), plus Barrier (`B`) and Rapid Fire (`RF`) dropped from destructible flying pods and capsules.
- **9 Enemy Archetypes:** Runner, Sniper, Wall Turret, Rotating Cannon, Flyer, Grenadier, Ambusher, Shield Unit, and Mounted Mini-Boss — every attack telegraphed, zero off-screen cheap shots.
- **1P & 2P Local Co-op:** Shared screen with anytime drop-in, independent lives/weapons, and fair co-op camera rescue.
- **Modes, Progression & Accessibility:** Easy / Normal / Hard difficulties, S/A/B/C stage medals, Stage Select for cleared stages, local high-score table, keyboard & gamepad remapping with hot-plug support, screen shake & flash reduction toggles, colorblind-safe bullet colors, assist options, auto-pause on focus loss, and an original hidden title-screen cheat code.

## Controls (Default — Remappable in Settings)
| Action | Player 1 (Keyboard) | Player 2 (Keyboard) | Gamepad |
|---|---|---|---|
| Move / 8-Way Aim | `W A S D` or Arrow Keys | Arrow Keys (in 2P) | Left Stick / D-Pad |
| Prone / Drop Through | `S` (`S` + `Space` to drop) | `Down` (`Down` + `Num0`) | Down + Jump |
| Variable Jump | `Space` | `Numpad 0` | Button 0 (A / Cross) |
| Fire (Hold) | `J` | `Numpad 1` | Button 2 (X / Square) / R2 |
| Stationary Aim-Lock | `Shift` | `Numpad 2` | Button 4 (L1) / L2 |
| Pause | `Escape` | `Pause` | Button 9 (Start) |
| 2P Drop-In | — | `Numpad 0` / `1` / `Enter` | Pad 2 Jump / Fire |

*Touch controls are available on mobile/tablet or via the top-bar `TOUCH` button.*

## Development Setup
Requires Node.js 20+.

```bash
npm install        # Install dev dependencies
npm run dev        # Start local dev server (http://127.0.0.1:4173)
npm run test       # Run headless unit, rules, campaign, stress & soak tests
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript strict type checking
npm run build      # Typecheck and build production bundle into dist/
npm run preview    # Preview the built production bundle locally
```

## Architecture
- `src/sim/` — 100% headless fixed 60 Hz simulation (`Simulation`), decoupled from rendering and audio.
- `src/engine/` — Seeded PRNG (`Mulberry32`), `ObjectPool`, swept AABB collision, `InputManager` (keyboard/gamepad/touch/replay), versioned `SaveManager` with corruption recovery.
- `src/data/` — Data-driven balance constants, weapons, enemies, palettes, and stage layouts.
- `src/render/` — Crisp `384×216` integer-scaled procedural pixel-art Canvas 2D renderer.
- `src/audio/` — Original Web Audio API chiptune sequencer and SFX synthesizer.
- `tests/` — Vitest unit, gameplay rules, 3-stage completion, 150+ entity stress, and 30-minute soak suites.

## License
Licensed under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md) for asset provenance.
