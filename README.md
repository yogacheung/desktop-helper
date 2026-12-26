# Orca Agent

A cross-platform (**macOS Apple Silicon & Intel, Windows, Linux**) transparent floating desktop companion & local AI monitor featuring official **Strike Freedom**, **Infinite Justice**, **Destiny**, **Akatsuki**, **Kira Yamato**, and **Lacus Clyne & Pink Haro** — rebuilt with authentic *Gundam SEED Destiny* battle choreography, live **Orca-Agent** sub-agent/model/tool/task tracking, **AI Yield Eco Mode**, custom drop-in characters, Pomodoro pill timer, optional synthesized anime SFX, Start on Login, and in-app GitHub Release updates.

---

## Download & Easy Install

Download the latest prebuilt installer directly from **GitHub Releases**:

👉 **[Download Latest Release (macOS / Windows / Linux)](https://github.com/yogacheung/desktop-helper/releases/latest)**

### macOS (`.dmg` — Apple Silicon & Intel)
1. Download **`Orca Agent-<version>-arm64.dmg`** (Apple Silicon M1–M4) or **`Orca Agent-<version>.dmg`** (Intel x64) from [Latest Releases](https://github.com/yogacheung/desktop-helper/releases/latest).
2. Double-click the `.dmg` file to open the installer window.
3. Drag **Orca Agent** into the **Applications** folder.
4. Launch **Orca Agent** from **Applications** or Spotlight.
   - *First launch note (unsigned build):* If macOS says the app cannot be verified, open **System Settings → Privacy & Security → Open Anyway**, or run once in Terminal:
     ```bash
     xattr -cr "/Applications/Orca Agent.app"
     ```
5. Enable **Start on Login** from the top menu bar tray icon (gold V-fin emblem) or inside the HUD (`ANIM` tab → **Start automatically on login**).

### Windows (`.exe` or `.msi`)
1. Download **`Orca Agent Setup <version>.exe`** (recommended guided installer) or **`.msi`** from [Latest Releases](https://github.com/yogacheung/desktop-helper/releases/latest).
2. Run the downloaded `.exe` or `.msi` installer.
   - *First launch note (unsigned build):* If Windows SmartScreen appears, click **More info → Run anyway**.
3. Follow the installer wizard (creates Start Menu & Desktop shortcuts and can launch immediately).
4. Enable **Start on Login** from the Windows System Tray icon or inside the HUD (`ANIM` tab → **Start automatically on login**).

### Linux (`.AppImage` or `.deb`)
- **AppImage (universal):**
  ```bash
  chmod +x Orca-Agent-*.AppImage
  ./Orca-Agent-*.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./orca-agent_*.deb
  ```
- Enable **Start on Login** from the tray icon or HUD (`ANIM` tab) — automatically creates `~/.config/autostart/orca-agent.desktop`.

---

## Automatic In-App Update Checker & Downloader
- The app automatically checks **GitHub Releases** on launch and matches the installer for your OS & CPU architecture.
- Click the version badge (e.g. **`Update vX.Y.Z ↓`**) in the HUD header, or choose **Check for Updates / Download Update** from the System Tray, to download the matched installer directly into `~/Downloads` with live progress and open it automatically.

---

## Characters (`UNITS` tab, click unit badge on pill, or System Tray)
- **ZGMF-X20A Strike Freedom Gundam** (*Mecha*) — Official Sunrise art + Voiture Lumiere Wings of Light, HiMAT Full Burst, real extracted Super DRAGOON Orbit, MX2200 Hex Lattice Shields.
- **ZGMF-X19A Infinite Justice Gundam** (*Mecha*) — Official Sunrise art + Fatum-01 flight pack, MA-M1911 rifle & backpack cannons, Twin Super Lacerta Beam Sabers, MX2002 Shield.
- **ZGMF-X42S Destiny Gundam** (*Mecha*) — Official Sunrise art + Scarlet Wings of Light, Arondight Anti-Ship Sword, Long-Range Beam Cannon & Palma Fiocina, Mirage Colloid afterimage dash.
- **ORB-01 Akatsuki Gundam (Oowashi/Shiranui)** (*Mecha*) — Official Sunrise art + Golden Yata-no-Kagami mirror armor & Shiranui DRAGOON turrets.
- **Kira Yamato** (*Pilot*) — SEED focus aura, telemetry recon, supportive pilot comms.
- **Lacus Clyne & Pink Haro** (*Pilot*) — Official Sunrise art + floating musical notes (`♪`/`♫`), orbiting Pink Haros, calming harmonic aura.
- **Custom Drop-In Characters (`+ Custom Folder`)**: Drop any transparent `.png` or `.webp` sprite into `~/.config/orca-agent/custom-units/` (macOS/Linux) or `%APPDATA%\orca-agent\custom-units\` (Windows) and click **Reload**!

## Desktop Helper Features
- **Orca-Agent Local AI Monitor (`ORCA`)**: Auto-detects local [orca-agent](https://github.com/yogacheung/orca-agent) workspaces (`config/local.yaml`, `agents/*.md`, `config/toolbox*.yaml`), live Ollama `/api/ps` models, LiteLLM & MCP status, how many local sub-agents (`orca-coder`, `orca-verifier`, runners) are working, each sub-agent's **CPU % / RAM**, **active model** (e.g. `qwen3.6:35b-a3b`, `gemma4:12b`), and **tools in use** (`delegate_local`, `worktree_exec`, `diff_summary`, `repo_map`, `task_queue`, `trace_log`).
- **Orca Task Queue & Progress (`TASKS`)**: Tracks `ops/` stages (`backlog`, `in-progress`, `reviews`, `escalations`, `done`), `.worktrees/`, acceptance criteria checklist progress, and overall sprint completion alongside Quick Tactical Notes.
- **AI Yield / Ultra-Low Eco Engine**: Automatically drops Desktop Helper's footprint whenever local AI agents or models are active (`1x` DPR canvas, `6–12 FPS` sleep-timed scheduler, no GPU backdrop blur, lazy sprite loading + texture eviction, V8 96 MB heap cap, HUD-aware polling, and shared single `ps` pass) — with live `HELPER: CPU % · RAM MB` self-telemetry in `SYS`.
- **Live System Telemetry (`SYS`)**: CPU %, cores, RAM % & GB, 30-sample dual sparkline, Disk %, Network `↓/↑`, Battery % (or Uptime/Load), Top 3 CPU Processes, and Desktop Helper self-footprint.
- **Pomodoro Mission Timer (`FOCUS`)**: `25m Focus`, `15m Sprint`, `5m Break` with live countdown chip on the floating pill (`⏱ 24:18`), native OS notifications, and celebratory finish.
- **Optional Synthesized Anime SFX**: Toggle pure Web Audio SFX (`ANIM` tab, muted by default) for beams, sabers, shields, SEED overdrive, Haro chirps, and Pomodoro completion.
- **4-Corner Snap Position & Selective Click-Through**: Empty transparent space passes clicks to apps behind; press **`Ctrl/Cmd + Shift + G`** or double-click the character to toggle the HUD.

---

## Development & Local Packaging
```bash
git clone https://github.com/yogacheung/desktop-helper.git
cd desktop-helper
npm install
npm test
npm start
```
*(If running inside an Electron-based IDE terminal where `ELECTRON_RUN_AS_NODE=1` is set, run `env -u ELECTRON_RUN_AS_NODE npm start`.)*

Build installers locally:
```bash
npm run build:mac    # macOS drag-to-Applications .dmg & .zip
npm run build:win    # Windows .exe (NSIS) & .msi installers
npm run build:linux  # Linux .AppImage & .deb
```
