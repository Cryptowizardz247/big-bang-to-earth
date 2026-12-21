# Big Bang to Earth — Interactive 3D Cosmic Simulation

A cinematic, real-time 3D WebGL simulation that plays like a video from the **Big Bang Singularity** through **Cosmic Inflation**, the **Cosmic Microwave Background**, the **First Stars**, the **Milky Way**, and the **Solar Nebula** all the way to our **Solar System and Planet Earth**.

## Features

- **Video-Style Playback**: Auto-plays smoothly across 8 cosmic chapters (90 seconds at `1.0x`), complete with Play/Pause, Restart, Playback Speed (`0.5x`, `1.0x`, `2.0x`, `4.0x`), and a scrubbable timeline with clickable chapter markers.
- **Cinematic Auto-Cam + Free Orbit**: Smoothly choreographed camera flight across 13.8 billion years of cosmic history—or drag anywhere at any time to freely orbit and zoom around the 3D scene.
- **Live Scientific Telemetry**: Displays the current cosmic epoch, age of the universe, temperature, and observable scale.
- **100% Procedural Assets & Shaders**: Custom GLSL shaders for the Cosmic Microwave Background (CMB) and Earth's Rayleigh atmospheric rim, plus procedural Canvas2D textures for Earth (continents, oceans, bump relief, clouds, night city lights), the Moon, Sun, and all 8 planets.
- **Procedural Web Audio Sound & Effects Engine**: Synthesizes an evolving multi-voice cosmic score routed through a real-time studio FX rack (convolution space reverb, stereo delay, dynamic filter, and compressor), paired with synchronized SFX—singularity compression riser, multi-layered Big Bang detonation, First Light CMB shimmer, stereo-panned star ignition chimes, planetary flyby Doppler whooshes, and Earth's ocean breeze. Includes an inline volume slider and instant unlock on first interaction.

## Cosmic Timeline (Chapters)

| Epoch | Time | Cosmic Age | Description |
| :--- | :--- | :--- | :--- |
| 01 | `00:00` | `t = 0 s` | **The Singularity** — Infinitely dense point of pure energy before space-time ignition |
| 02 | `00:06` | `10⁻³⁶ s → 1 s` | **Cosmic Inflation & Plasma** — Exponential expansion and cooling quark-gluon plasma |
| 03 | `00:16` | `380,000 yrs` | **Recombination & First Light** — The Cosmic Microwave Background (CMB) sphere |
| 04 | `00:26` | `200M yrs` | **Cosmic Web & First Stars** — Hydrogen filaments and Population III stars |
| 05 | `00:38` | `1B → 9B yrs` | **Birth of the Milky Way** — Spiral arms coalescing toward the Orion Spur |
| 06 | `00:52` | `4.6 Gya` | **Solar Nebula & Accretion Disk** — Collapsing molecular cloud and protosun ignition |
| 07 | `01:04` | `13.7B yrs` | **Our Solar System** — Sun, asteroid belt, and all 8 planets in orbit |
| 08 | `01:18` | `13.8B yrs (Now)` | **Planet Earth** — Oceans, clouds, city lights, atmosphere, and the Moon |

## Controls

- **Space**: Play / Pause
- **Left / Right Arrow**: Seek ±3 seconds
- **Drag / Scroll**: Orbit and zoom freely in 3D space
- **C**: Toggle between `Auto Cam` and `Free Orbit`
- **R**: Restart from the Singularity
- **M**: Mute / Unmute procedural ambient audio

## Running Locally

Because the app uses standard ES Modules (`<script type="importmap">`), serve the directory over any local static HTTP server (no build step or `npm install` required):

```bash
# Using Python 3
python3 -m http.server 8080

# Or using Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.
