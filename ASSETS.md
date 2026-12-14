# Assets & Licensing (`ASSETS.md`)

All visual, audio, and data assets in **IRON VANGUARD** are **100% original** and licensed under the project's [MIT License](LICENSE). No third-party copyrighted sprites, music, sound effects, logos, or level layouts are included.

## Visual Assets
| Asset | Origin | License | Source File |
|---|---|---|---|
| 16-Color Military Sci-Fi Palette & Colorblind-Safe Bullet Palette | Original procedural palette | MIT | `src/data/palettes.ts` |
| Player 1 & Player 2 Armored Commando Sprites (idle, 6-frame run, somersault jump, prone, 8-way aim, muzzle flash, barrier aura) | Original Canvas 2D procedural pixel art | MIT | `src/render/renderer.ts` |
| 9 Enemy Archetypes (Runner, Sniper, Wall Turret, Rotating Cannon, Flyer, Grenadier, Ambusher, Shield Unit, Mounted Mini-Boss) | Original Canvas 2D procedural pixel art | MIT | `src/render/renderer.ts` |
| 3 Multi-Phase Bosses (Iron Colossus, Core Sentinel, Valkyrie-X Dreadnought) | Original Canvas 2D procedural pixel art | MIT | `src/render/renderer.ts` |
| Parallax Stage Themes (Redline Metropolis, Reactor Shaft Zero, Orbital Maglev Express) | Original Canvas 2D procedural pixel art | MIT | `src/render/renderer.ts` |
| Flying Weapon Pods, Capsules, Pickups, Barrels, Barricades, HUD & Explosions | Original Canvas 2D procedural pixel art | MIT | `src/render/renderer.ts` |

## Audio Assets
| Asset | Origin | License | Source File |
|---|---|---|---|
| Chiptune Music Tracks (Title, Stage 1, Stage 2, Stage 3, Boss, Victory, Game Over) | Original Web Audio API procedural synthesis | MIT | `src/audio/audioEngine.ts` |
| Sound Effects (5 weapon firing SFX, jump, hit, shield deflect, telegraph chime, explosions, pickups, checkpoint, boss laser/phase/defeat, cheat chime) | Original Web Audio API oscillators + LFSR noise buffer | MIT | `src/audio/audioEngine.ts` |

## Replaced Legacy References
All prior third-party franchise references (`CONTRA III: THE ALIEN WARS` in `index.html` and `README.md`) were removed and replaced with the original **IRON VANGUARD: Operation Red Horizon** identity.
