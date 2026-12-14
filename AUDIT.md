# Baseline Audit (`AUDIT.md`)

**Baseline Commit:** `d3a3e9241fa61bad7ac8d42ddd8523e8f07bf1d6` (`main`)
**Working Branch:** `feat/iron-vanguard-release`
**Audit Date:** 2026-12-15

## 1. Current Stack & Architecture
- **Files:** `index.html` (2,058 lines, 74.6 KB), `README.md` (99 lines), `LICENSE` (MIT).
- **Stack:** Single-file HTML5 + CSS + inline vanilla JavaScript, Canvas 2D (`384x216` logical), Web Audio API synthesis. Zero external dependencies, no build tool, no test runner, no linter, no type checker, no CI.
- **Internal Structure (all inside one IIFE in `index.html`):**
  - `InputManager`: Keyboard, basic single-player Gamepad polling, touch overlay.
  - `AudioManager`: Web Audio API oscillators/noise buffers + `setInterval`-based 145 BPM BGM.
  - `SpriteRenderer`: Procedural rectangle-based Canvas 2D drawing.
  - `ParticleSystem`: Unpooled arrays (`particles`, `popups`) using `Array.splice`.
  - `ContraGame`: Monolithic class mixing DOM UI, game state, physics, AI, boss logic, collision, and HUD rendering.

## 2. What Works (Verified in Browser at `http://127.0.0.1:4173/`)
- Loads cleanly with HTTP 200 and 0 console errors.
- Title screen renders with difficulty buttons (`EASY`, `NORMAL`, `HARD`), controls modal, audio volume/mute controls.
- Clicking `START MISSION` starts Stage 1 gameplay; holding `D` + `J` + `Space` moves, shoots, jumps, destroys enemies, and updates HUD (`SCR 000300`, `HP:3`, `BOMB:2`, `[1:AR]`).
- Fixed 60 Hz `requestAnimationFrame` accumulator loop (`FIXED_DT = 1/60`).
- 8-directional aiming, drop-through platforms, 4 weapons (`AR`, `S`, `L`, `H`), 4 enemy types (`infantry`, `alien`, `drone`, `armored`), 1 three-phase boss.

## 3. What Is Broken or Deficient (With Repro Steps)
1. **Third-party IP / Trademark references (Blocker):**
   - `index.html` lines 6, 269, 284–285 display `CONTRA III: THE ALIEN WARS`.
   - `README.md` lines 5, 87–96 reference *Contra III: The Alien Wars* and *Konami*.
   - **Repro:** Open `index.html` — title bar and title screen logo show `CONTRA III`.
2. **No coyote time, jump buffer, or variable jump height:**
   - `index.html:1419`: Jump requires exact `p.onGround` on press frame; releasing jump does not cut vertical velocity.
3. **Unforgiving full-sprite hurtbox & no safe respawn:**
   - `index.html:1638, 1757`: Uses full `20x28` player rect; `_hitPlayer()` simply bounces player upward (`p.vy = -180`) in-place without checking hazards or resetting weapon.
4. **No prone state or weapon loss on death:**
   - Player only crouches slightly (`crouchOffset = 8`) without hitbox reduction; weapons are never lost on death.
5. **Unwarned off-screen enemy firing & no attack telegraphs on regular enemies:**
   - `index.html:1708`: Enemies activate up to `1.15 * LOGICAL_W` (off-screen) and fire without telegraph animation/flash.
6. **Non-deterministic RNG & unpooled allocations:**
   - Uses `Math.random()` everywhere; bullets and particles allocate/splice every frame.
7. **Coupled simulation & rendering:**
   - Cannot run headless tests or deterministic input replays.
8. **No integer scaling:**
   - CSS `width: min(94vw, calc(84vh * 16 / 9))` produces fractional scaling and uneven pixels.
9. **No auto-pause on focus loss:**
   - `blur` clears keys (`index.html:458`) but leaves simulation running while unfocused.
10. **Debug hook exposed in production:**
    - `window.__GAME__` is unconditionally attached.

## 4. Gaps Against Target Spec
- **Weapons:** Missing 5th weapon (Machine Gun), missing timed pickups (Barrier, Rapid Fire), missing destructible flying weapon pods.
- **Enemies:** Only 4 types (spec requires >= 8 distinct types with telegraphs).
- **Stages & Bosses:** Only 1 horizontal stage and 1 boss (spec requires >= 3 stages: horizontal, vertical climb, rule-changing auto-scroll/chase, each with checkpoints and multi-phase bosses).
- **Modes & Progression:** No 2-player local co-op, no Continue screen, no per-stage medal rating, no local high-score table, no Stage Select, no hidden cheat code, no Ending/Credits screens.
- **Controls & Accessibility:** No key/gamepad remapping, no gamepad hot-plug handling, no persisted settings (`localStorage`), no screen-shake/flash-reduction toggles, no colorblind-safe bullet palette, no assist options.
- **Engineering & Release:** No modular architecture, no data files, no TypeScript/linting/formatting, no unit/rules/completion/soak tests, no CI workflow, no `ASSETS.md`/`CHANGELOG.md`, no error boundary.

## 5. Asset Origins & Licenses
- All existing procedural sprites and Web Audio synth code in `index.html` are original MIT-licensed code written in commit `2d9923b`.
- **IP Replacement Required:** Remove all `CONTRA III`, `THE ALIEN WARS`, and `Konami` text/branding from `index.html` and `README.md`, and replace with original game identity **IRON VANGUARD**.

## 6. Performance & Quality Baseline
- **Bundle size:** 74.6 KB single HTML file.
- **Console errors:** 0 on load and basic Stage 1 play.
- **Automated tests:** 0 tests, 0% headless coverage.
- **Memory / Soak:** Unverified; unpooled bullets/particles and `setInterval` audio timer have no soak verification.
