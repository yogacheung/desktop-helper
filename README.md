# Gundam SEED Destiny Desktop Helper

A cross-platform (**macOS, Windows, Linux**) transparent floating desktop companion featuring **Strike Freedom**, **Infinite Justice**, **Akatsuki**, **Kira Yamato**, and **Lacus Clyne & Pink Haro**, with 11 animations, per-character CPU/RAM/Idle reactions, built-in system telemetry, Pomodoro timer, tasks, Start on Login, and GitHub Release update checking.

---

## Download & Easy Install

Download the latest prebuilt installer directly from **GitHub Releases**:

👉 **[Download Latest Release (macOS / Windows / Linux)](https://github.com/yogacheung/desktop-helper/releases/latest)**

### macOS (`.dmg`)
1. Download **`Gundam Desktop Helper-<version>-arm64.dmg`** (Apple Silicon) or **`.dmg`** from [Latest Releases](https://github.com/yogacheung/desktop-helper/releases/latest).
2. Double-click the `.dmg` file to open the installer window.
3. Drag **Gundam Desktop Helper** into the **Applications** folder.
4. Launch **Gundam Desktop Helper** from **Applications** or Spotlight.
   - *First launch note (unsigned build):* If macOS says the app cannot be verified, open **System Settings → Privacy & Security → Open Anyway**, or run once in Terminal:
     ```bash
     xattr -cr "/Applications/Gundam Desktop Helper.app"
     ```
5. Enable **Start on Login** from the top menu bar tray icon (gold V-fin emblem) or inside the HUD (`ANIM` tab → **Start automatically on login**).

### Windows (`.exe` or `.msi`)
1. Download **`Gundam Desktop Helper Setup <version>.exe`** (recommended guided installer) or **`.msi`** from [Latest Releases](https://github.com/yogacheung/desktop-helper/releases/latest).
2. Run the downloaded `.exe` or `.msi` installer.
   - *First launch note (unsigned build):* If Windows SmartScreen appears, click **More info → Run anyway**.
3. Follow the installer wizard (creates Start Menu & Desktop shortcuts and can launch immediately).
4. Enable **Start on Login** from the Windows System Tray icon or inside the HUD (`ANIM` tab → **Start automatically on login**).

### Linux (`.AppImage` or `.deb`)
- **AppImage (universal):**
  ```bash
  chmod +x Gundam-Desktop-Helper-*.AppImage
  ./Gundam-Desktop-Helper-*.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./Gundam-Desktop-Helper-*.deb
  ```
- Enable **Start on Login** from the tray icon or HUD (`ANIM` tab) — automatically creates `~/.config/autostart/gundam-desktop-helper.desktop`.

---

## Automatic Update Checker
- The app automatically checks **GitHub Releases** on launch and matches the installer for your OS & CPU architecture.
- Click the version badge (e.g. **`v1.1.0`** / **`Update vX.Y.Z ↓`**) in the HUD header, or choose **Check for Updates** from the System Tray, to download the newest installer directly.

---

## Characters (`UNITS` tab, click unit badge on pill, or System Tray)
- **ZGMF-X20A Strike Freedom Gundam** (*Mecha*) — 5 poses + Voiture Lumiere Wings of Light, HiMAT Full Burst, Super DRAGOON Orbit, MX2200 Beam Shields.
- **ZGMF-X19A Infinite Justice Gundam** (*Mecha*) — Fatum-01 flight pack, MA-M1911 rifle & backpack cannons, Twin Super Lacerta Beam Sabers, MX2002 Shield.
- **ORB-01 Akatsuki Gundam (Shiranui)** (*Mecha*) — Golden Yata-no-Kagami mirror armor, Shiranui DRAGOON turrets & golden barrier.
- **Kira Yamato** (*Pilot*) — SEED focus aura, telemetry recon, supportive pilot comms.
- **Lacus Clyne & Pink Haro** (*Pilot*) — Floating musical notes (`♪`/`♫`), orbiting Pink Haros, calming harmonic aura.

## Per-Character Reactive Animations (Idle, CPU & RAM)
When **Auto-react** is enabled, each character responds with its own signature animation profile:
- **Strike Freedom**: Moderate CPU → `DRAGOON Orbit` · High CPU → `Full Burst` · High RAM → `Beam Shield` · Overload → `SEED Mode` · Extended Idle → `Standby`
- **Infinite Justice**: Moderate CPU → `Cruise` · High CPU → `Beam Saber` · Elevated RAM → `Evasive Roll` · High RAM → `Beam Shield` · Overload → `Full Burst`
- **Akatsuki**: Moderate CPU → `Radar Scan` · High CPU → `DRAGOON Orbit` · High RAM → `Mirror Barrier` · Peak CPU → `Overdrive`
- **Kira & Lacus**: Active CPU → `Radar Scan` / `Orbiting Pink Haros` · High CPU → `SEED Focus` / `Song of Courage` · Extended Idle → `Standby`

## Desktop Helper Features
- **Live System Telemetry (`SYS`)**: CPU %, cores, RAM % & GB, 30-sample dual sparkline, Disk %, Network `↓/↑`, and Battery % (or Uptime/Load).
- **11 Manual Animations (`ANIM`)**: `Hover`, `Cruise`, `Full Burst ⚡`, `DRAGOON`, `Shield`, `Beam Saber`, `SEED Mode`, `Radar Scan`, `Evasive Roll`, `Salute`, `Standby`.
- **Pomodoro Mission Timer (`FOCUS`)**: `25m Focus`, `15m Sprint`, `5m Break` with native OS notifications.
- **Quick Tactical Tasks (`TASKS`)**: Local persistent desktop checklist.
- **Selective Click-Through & Global Shortcut**: Empty transparent space passes clicks to apps behind; press **`Ctrl/Cmd + Shift + G`** or double-click the character to toggle the HUD.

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
