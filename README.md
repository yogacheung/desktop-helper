# Gundam SEED Destiny Desktop Helper

A cross-platform (**macOS, Windows, Linux**) transparent floating desktop companion featuring studio-anime **ZGMF-X20A Strike Freedom**, **ZGMF-X19A Infinite Justice**, and **ORB-01 Akatsuki (Shiranui)** with 11 animations and a live system telemetry HUD.

## Core Roster (`UNITS` tab or click unit code on pill)
- **ZGMF-X20A Strike Freedom Gundam** (*Kira Yamato*) — 5 poses (`idle`, `full_burst`, `patrol`, `beam_shield`, `sleep`) + cyan/gold Voiture Lumiere Wings of Light.
- **ZGMF-X19A Infinite Justice Gundam** (*Athrun Zala*) — Fatum-01 flight pack, crimson/emerald beam sabers & shields.
- **ORB-01 Akatsuki Gundam (Shiranui)** (*Mu La Flaga*) — Metallic gold Yata-no-Kagami mirror armor + golden Shiranui DRAGOON aura.

## 11 Animations (`ANIM` tab or System Tray)
1. **Hover Ready (`idle`)** — Clean, crisp silhouette with anti-gravity hover and V-fin star glint.
2. **High-Mobility Cruise (`patrol`)** — Aerodynamic flight pose with optional desktop edge patrolling.
3. **HiMAT Full Burst (`full_burst`)** — Twin beam rifle volleys, hip railgun beams, Callidus core glow, and luminous Wings of Light.
4. **Super DRAGOON Orbit (`dragoon_orbit`)** — 8 3D depth-sorted pods orbiting with thruster trails.
5. **Beam Shield (`beam_shield`)** — Dual translucent hexagonal energy shields.
6. **Twin Beam Saber (`beam_saber`)** — Crossed plasma saber slash arcs.
7. **SEED Mode Overdrive (`overdrive`)** — Rising golden/unit energy motes & expanding shockwave rings.
8. **Tactical Radar Scan (`radar_scan`)** — Rotating holographic targeting reticles & sonar sweep.
9. **Evasive Barrel Roll (`barrel_roll`)** — High-speed 360° aerial evasive roll.
10. **Salute (`salute`)** — Click reaction with energetic lift & pilot comms.
11. **Standby (`sleep`)** — Calm low-power hover with drifting `Z` glyphs.

## Desktop Helper Features
- **Live System Monitor (`SYS`)**: CPU %, cores, RAM % & GB, 30-sample dual sparkline, Disk %, Network `↓/↑`, and Battery % (or Uptime/Load).
- **Smart Auto-Reactions**: Auto-engages **Full Burst** on CPU spikes (> 82%) and **Beam Shields** on high RAM (> 88%) or low battery (≤ 18%).
- **Pomodoro Mission Timer (`FOCUS`)**: `25m Focus`, `15m Sprint`, `5m Break` with native OS notifications.
- **Quick Tactical Tasks (`TASKS`)**: Local persistent desktop checklist.
- **Start on Login**: Toggle automatic startup directly from the System Tray / Menu Bar or the HUD (`ANIM` tab) across macOS, Windows, and Linux.
- **Selective Click-Through**: Empty transparent space passes clicks directly to apps underneath.

## Quick Start (Development)
```bash
npm install
npm start
```
*(If running inside an Electron-based IDE terminal where `ELECTRON_RUN_AS_NODE=1` is set, run `env -u ELECTRON_RUN_AS_NODE npm start`.)*

## Easy Install & Cross-Platform Packaging
Pre-configured with `electron-builder` and GitHub Actions (`.github/workflows/release.yml`):
```bash
npm run build:mac    # macOS drag-to-Applications .dmg & .zip
npm run build:win    # Windows guided .exe (NSIS) & .msi installers
npm run build:linux  # Linux .AppImage & .deb
```
Pushing a release tag (`git tag v1.0.0 && git push origin v1.0.0`) automatically builds and publishes macOS (`.dmg`/`.zip`), Windows (`.exe`/`.msi`), and Linux (`.AppImage`/`.deb`) installers via GitHub Actions.
