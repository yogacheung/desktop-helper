const {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  screen,
  Notification,
  globalShortcut,
  shell,
  dialog,
  session,
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { SystemMonitor } = require('./systemMonitor');
const { OrcaMonitor } = require('./orcaMonitor');
const { createStrikeFreedomTrayPng } = require('./trayIcon');
const { getAutoLaunchEnabled, setAutoLaunchEnabled } = require('./autoLaunch');
const { checkForGithubUpdate, downloadUpdateFile } = require('./updater');
const { getCharacterCatalog } = require('../shared/characterCatalog');
const { loadCustomUnits, ensureCustomUnitsDir } = require('./customUnits');

// Keep Electron memory footprint lean so local AI models retain maximum unified RAM & CPU
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=96');
app.commandLine.appendSwitch('disable-http-cache');

// Linux transparency fix: ensure ARGB visuals are enabled before app ready
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
}

const WINDOW_WIDTH = 460;
const WINDOW_HEIGHT = 556;

const VALID_POWER_MODES = new Set(['auto', 'eco', 'standard']);
const ALLOWED_INSTALLER_EXTS = new Set(['.dmg', '.zip', '.exe', '.msi', '.appimage', '.deb']);

function isTrustedRepoUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\/github\.com\/yogacheung\/(desktop-helper|orca-agent)(\/|$)/i.test(url)
  );
}

let mainWindow = null;
let tray = null;
let monitorTimer = null;
let isAlwaysOnTop = true;
let isClickThroughLocked = false;
let currentUnitId = 'strike_freedom';
let latestUpdateResult = null;
let updateCheckInFlight = null;
let isDownloadingUpdate = false;
let customUnitsCache = [];
let hudState = { hudOpen: false, activeTab: 'sys' };
let powerMode = 'auto'; // 'auto' (AI Yield) | 'eco' (Ultra-Low) | 'standard'
let lastEcoActive = false;
let lastOrcaSummaryLabel = 'Mode: Normal CPU / RAM Monitor';
let samplingInFlight = false;

const systemMonitor = new SystemMonitor();
let orcaMonitor = null;

function getStateFilePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadAppState() {
  try {
    const raw = fs.readFileSync(getStateFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAppState(patch) {
  try {
    const existing = loadAppState();
    const merged = { ...existing, ...patch };
    fs.writeFileSync(getStateFilePath(), JSON.stringify(merged, null, 2), 'utf8');
  } catch {
    // ignore write failures
  }
}

function loadWindowPosition() {
  const parsed = loadAppState();
  if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
    return { x: parsed.x, y: parsed.y };
  }
  return getDefaultPosition();
}

function saveWindowPosition(x, y) {
  saveAppState({ x, y });
}

function getDefaultPosition() {
  const workArea = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(workArea.x + workArea.width - WINDOW_WIDTH - 20),
    y: Math.round(workArea.y + workArea.height - WINDOW_HEIGHT - 12),
  };
}

function clampToDisplays(x, y) {
  const displays = screen.getAllDisplays();
  const minX = Math.min(...displays.map((d) => d.workArea.x)) - 120;
  const maxX = Math.max(...displays.map((d) => d.workArea.x + d.workArea.width)) - 120;
  const minY = Math.min(...displays.map((d) => d.workArea.y)) - 80;
  const maxY = Math.max(...displays.map((d) => d.workArea.y + d.workArea.height)) - 120;
  return {
    x: Math.max(minX, Math.min(maxX, Math.round(x))),
    y: Math.max(minY, Math.min(maxY, Math.round(y))),
  };
}

function sendCommand(type, payload = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app:command', { type, payload });
  }
}

function applyAlwaysOnTop(win, enabled) {
  isAlwaysOnTop = enabled;
  if (!win || win.isDestroyed()) return;
  if (process.platform === 'darwin') {
    win.setAlwaysOnTop(enabled, enabled ? 'floating' : 'normal');
    win.setVisibleOnAllWorkspaces(enabled, { visibleOnFullScreen: true });
  } else {
    win.setAlwaysOnTop(enabled, enabled ? 'screen-saver' : 'normal');
  }
}

function createMainWindow() {
  const savedPos = loadWindowPosition();
  const initialPos = clampToDisplays(savedPos.x, savedPos.y);

  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    x: initialPos.x,
    y: initialPos.y,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: true,
    },
  });

  applyAlwaysOnTop(mainWindow, true);
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  // Strict Electron navigation & popup hardening
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('moved', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const [x, y] = mainWindow.getPosition();
    saveWindowPosition(x, y);
  });

  mainWindow.on('show', () => {
    scheduleNextSample(150);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function snapWindowToCorner(corner) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const wa = screen.getPrimaryDisplay().workArea;
  let x = wa.x + wa.width - WINDOW_WIDTH - 20;
  let y = wa.y + wa.height - WINDOW_HEIGHT - 12;
  if (corner === 'bottom-left') {
    x = wa.x + 20;
  } else if (corner === 'top-right') {
    y = wa.y + 12;
  } else if (corner === 'top-left') {
    x = wa.x + 20;
    y = wa.y + 12;
  }
  mainWindow.setPosition(Math.round(x), Math.round(y));
  saveWindowPosition(Math.round(x), Math.round(y));
}

function getActiveCatalog(unitId) {
  const custom = customUnitsCache.find((u) => u.id === unitId);
  if (custom) {
    const base = getCharacterCatalog('strike_freedom');
    return {
      ...base,
      id: custom.id,
      title: custom.fullName,
    };
  }
  return getCharacterCatalog(unitId);
}

function setActiveUnitFromMain(unitId) {
  const cat = getActiveCatalog(unitId);
  currentUnitId = cat.id;
  if (tray) {
    tray.setToolTip(`Orca Agent — ${cat.title}`);
    tray.setContextMenu(buildTrayMenu());
  }
}

function setPowerModeFromMain(nextMode) {
  const normalized = VALID_POWER_MODES.has(nextMode) ? nextMode : 'auto';
  powerMode = normalized;
  saveAppState({ powerMode: normalized });
  if (tray) tray.setContextMenu(buildTrayMenu());
  sendCommand('sync-power-mode', { powerMode: normalized });
  scheduleNextSample(120);
  return normalized;
}

function buildTrayMenu() {
  const catalog = getActiveCatalog(currentUnitId);
  const customMenuItems =
    customUnitsCache.length > 0
      ? [
          { type: 'separator' },
          ...customUnitsCache.map((u) => ({
            label: `${u.name} (Custom)`,
            type: 'radio',
            checked: currentUnitId === u.id,
            click: () => {
              setActiveUnitFromMain(u.id);
              sendCommand('set-unit', { unitId: u.id });
            },
          })),
        ]
      : [];
  return Menu.buildFromTemplate([
    {
      label: catalog.title,
      enabled: false,
    },
    {
      label: lastOrcaSummaryLabel,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Toggle Tactical HUD  (Ctrl/Cmd+Shift+G)',
      click: () => sendCommand('toggle-hud'),
    },
    {
      label: 'Open AI Sessions Monitor',
      click: () => {
        if (mainWindow && !mainWindow.isVisible()) mainWindow.show();
        sendCommand('open-tab', { tab: 'orca' });
      },
    },
    {
      label: 'Select Orca Workspace Folder...',
      click: () => selectOrcaWorkspaceDialog(),
    },
    {
      label: 'Show / Hide Companion',
      click: () => {
        if (!mainWindow) return;
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Power / AI Yield Mode',
      submenu: [
        {
          label: 'AI Yield (Auto Eco when AI runs)',
          type: 'radio',
          checked: powerMode === 'auto',
          click: () => setPowerModeFromMain('auto'),
        },
        {
          label: 'Ultra-Low Eco (Min CPU & RAM)',
          type: 'radio',
          checked: powerMode === 'eco',
          click: () => setPowerModeFromMain('eco'),
        },
        {
          label: 'Standard (Higher FPS)',
          type: 'radio',
          checked: powerMode === 'standard',
          click: () => setPowerModeFromMain('standard'),
        },
      ],
    },
    {
      label: 'Character / Mobile Suit',
      submenu: [
        {
          label: 'ZGMF-X20A Strike Freedom (Mecha)',
          type: 'radio',
          checked: currentUnitId === 'strike_freedom',
          click: () => {
            setActiveUnitFromMain('strike_freedom');
            sendCommand('set-unit', { unitId: 'strike_freedom' });
          },
        },
        {
          label: 'ZGMF-X19A Infinite Justice (Mecha)',
          type: 'radio',
          checked: currentUnitId === 'infinite_justice',
          click: () => {
            setActiveUnitFromMain('infinite_justice');
            sendCommand('set-unit', { unitId: 'infinite_justice' });
          },
        },
        {
          label: 'ZGMF-X42S Destiny Gundam (Mecha)',
          type: 'radio',
          checked: currentUnitId === 'destiny',
          click: () => {
            setActiveUnitFromMain('destiny');
            sendCommand('set-unit', { unitId: 'destiny' });
          },
        },
        {
          label: 'ORB-01 Akatsuki Shiranui (Mecha)',
          type: 'radio',
          checked: currentUnitId === 'akatsuki',
          click: () => {
            setActiveUnitFromMain('akatsuki');
            sendCommand('set-unit', { unitId: 'akatsuki' });
          },
        },
        { type: 'separator' },
        {
          label: 'Kira Yamato (Pilot)',
          type: 'radio',
          checked: currentUnitId === 'kira',
          click: () => {
            setActiveUnitFromMain('kira');
            sendCommand('set-unit', { unitId: 'kira' });
          },
        },
        {
          label: 'Lacus Clyne & Haro (Pilot)',
          type: 'radio',
          checked: currentUnitId === 'lacus',
          click: () => {
            setActiveUnitFromMain('lacus');
            sendCommand('set-unit', { unitId: 'lacus' });
          },
        },
        ...customMenuItems,
        { type: 'separator' },
        {
          label: 'Open Custom Units Folder...',
          click: () => {
            const dir = ensureCustomUnitsDir();
            shell.openPath(dir);
          },
        },
      ],
    },
    {
      label: 'Animations',
      submenu: catalog.animations.map((anim) => ({
        label: anim.trayLabel,
        click: () => sendCommand('set-animation', { mode: anim.mode }),
      })),
    },
    { type: 'separator' },
    {
      label: 'Start on Login',
      type: 'checkbox',
      checked: getAutoLaunchEnabled(app),
      click: (item) => {
        const active = setAutoLaunchEnabled(app, item.checked);
        sendCommand('sync-auto-launch', { enabled: active });
        if (tray) tray.setContextMenu(buildTrayMenu());
      },
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: isAlwaysOnTop,
      click: (item) => {
        applyAlwaysOnTop(mainWindow, item.checked);
      },
    },
    {
      label: 'Click-Through Lock (Ghost Mode)',
      type: 'checkbox',
      checked: isClickThroughLocked,
      click: (item) => {
        isClickThroughLocked = item.checked;
        if (mainWindow && !mainWindow.isDestroyed() && isClickThroughLocked) {
          mainWindow.setIgnoreMouseEvents(true, { forward: true });
        }
        sendCommand('set-ghost-lock', { locked: isClickThroughLocked });
      },
    },
    {
      label: 'Snap Position',
      submenu: [
        { label: 'Bottom-Right (Default)', click: () => snapWindowToCorner('bottom-right') },
        { label: 'Bottom-Left', click: () => snapWindowToCorner('bottom-left') },
        { label: 'Top-Right', click: () => snapWindowToCorner('top-right') },
        { label: 'Top-Left', click: () => snapWindowToCorner('top-left') },
      ],
    },
    {
      label:
        latestUpdateResult && latestUpdateResult.ok && latestUpdateResult.hasUpdate
          ? `Download Update (v${app.getVersion()} → v${latestUpdateResult.latestVersion})`
          : `Check for Updates (v${app.getVersion()})`,
      click: async () => {
        const result = await runUpdateCheck(false);
        // Bring hidden-dock macOS app to front so the update dialog never spawns behind other windows
        if (process.platform === 'darwin') {
          app.focus({ steal: true });
        }
        if (!result.ok) {
          const { response } = await dialog.showMessageBox({
            type: 'warning',
            title: 'Update Check Failed',
            message: 'Unable to check GitHub Releases right now.',
            detail: result.error || 'Please check your internet connection.',
            buttons: ['Open GitHub Releases', 'Close'],
          });
          if (response === 0 && isTrustedRepoUrl(result.releaseUrl)) {
            shell.openExternal(result.releaseUrl);
          }
          return;
        }
        if (!result.hasUpdate) {
          await dialog.showMessageBox({
            type: 'info',
            title: 'Up to Date',
            message: `Orca Agent v${result.currentVersion} is up to date!`,
            buttons: ['OK'],
          });
          return;
        }
        if (result.pendingBuild) {
          const { response } = await dialog.showMessageBox({
            type: 'info',
            title: `Update Building: v${result.latestVersion}`,
            message: `Orca Agent v${result.latestVersion} is tagged on GitHub and installers are currently building.`,
            detail: `Current version: v${result.currentVersion}. Check again in a few minutes for direct installer download, or open GitHub Releases to check progress.`,
            buttons: ['Open GitHub Releases', 'Later'],
            defaultId: 0,
          });
          if (response === 0 && isTrustedRepoUrl(result.releaseUrl)) {
            shell.openExternal(result.releaseUrl);
          }
          return;
        }
        const buttons = result.hasDirectAsset
          ? ['Download & Open Installer', 'Open GitHub Releases', 'Later']
          : ['Open GitHub Releases', 'Later'];
        const { response } = await dialog.showMessageBox({
          type: 'info',
          title: `Update Available: v${result.latestVersion}`,
          message: `A new version (v${result.latestVersion}) is available on GitHub!`,
          detail: result.assetName
            ? `Installer ready for your system: ${result.assetName}`
            : `Current version: v${result.currentVersion}. Open GitHub Releases to download.`,
          buttons,
          defaultId: 0,
        });
        if (result.hasDirectAsset && response === 0) {
          const dl = await performDirectDownload(result.downloadUrl, result.assetName);
          if (!dl.ok) {
            if (process.platform === 'darwin') app.focus({ steal: true });
            const { response: errResp } = await dialog.showMessageBox({
              type: 'warning',
              title: 'Update Download Failed',
              message: 'Could not download the update installer directly.',
              detail: dl.error || 'Please try downloading from GitHub Releases.',
              buttons: ['Open GitHub Releases', 'Close'],
            });
            if (errResp === 0 && isTrustedRepoUrl(result.releaseUrl)) {
              shell.openExternal(result.releaseUrl);
            }
          }
        } else if (
          ((result.hasDirectAsset && response === 1) || (!result.hasDirectAsset && response === 0)) &&
          isTrustedRepoUrl(result.releaseUrl)
        ) {
          shell.openExternal(result.releaseUrl);
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Orca Agent',
      click: () => app.quit(),
    },
  ]);
}

function createTray() {
  const headIconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  let icon;
  if (fs.existsSync(headIconPath)) {
    icon = nativeImage.createFromPath(headIconPath);
  } else {
    icon = nativeImage.createFromBuffer(createStrikeFreedomTrayPng(32));
  }
  if (process.platform === 'darwin') {
    icon = icon.resize({ width: 20, height: 20, quality: 'best' });
  } else {
    icon = icon.resize({ width: 32, height: 32, quality: 'best' });
  }
  tray = new Tray(icon);
  tray.setToolTip('Orca Agent — ZGMF-X20A Strike Freedom');
  tray.setContextMenu(buildTrayMenu());
  tray.on('double-click', () => {
    if (!mainWindow) return;
    mainWindow.show();
    sendCommand('toggle-hud');
  });
}

function getHelperSelfStats() {
  try {
    const metrics = app.getAppMetrics();
    let cpu = 0;
    let ramKb = 0;
    for (const m of metrics) {
      if (m.cpu && typeof m.cpu.percentCPUUsage === 'number') {
        cpu += m.cpu.percentCPUUsage;
      }
      if (m.memory && typeof m.memory.workingSetSize === 'number') {
        ramKb += m.memory.workingSetSize;
      }
    }
    return {
      cpuPercent: Math.round(cpu * 10) / 10,
      ramMb: Math.round(ramKb / 1024),
    };
  } catch {
    return { cpuPercent: 0, ramMb: Math.round(process.memoryUsage().rss / (1024 * 1024)) };
  }
}

function computeNextPollMs(ecoActive) {
  if (hudState.hudOpen) {
    return ecoActive ? 3500 : 2000;
  }
  return ecoActive ? 5000 : 3500;
}

function scheduleNextSample(delayMs) {
  if (monitorTimer) {
    clearTimeout(monitorTimer);
    monitorTimer = null;
  }
  monitorTimer = setTimeout(() => {
    pushTelemetrySample();
  }, delayMs);
}

async function pushTelemetrySample() {
  if (samplingInFlight) return;
  if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) {
    // Pause polling completely while companion window is hidden
    return;
  }
  samplingInFlight = true;
  try {
    // Single lightweight native `ps` snapshot shared by OrcaMonitor & SystemMonitor
    const processes = await orcaMonitor.sampleProcesses();
    const deepOrca = hudState.hudOpen && (hudState.activeTab === 'orca' || hudState.activeTab === 'tasks');
    const [sysData, orcaData] = await Promise.all([
      systemMonitor.sample({
        hudOpen: hudState.hudOpen,
        activeTab: hudState.activeTab,
        ecoMode: lastEcoActive,
        processes,
      }),
      orcaMonitor.sample({ processes, deep: deepOrca }),
    ]);

    const aiBusy = Boolean(orcaData?.summary?.aiProcessingActive);
    const highLoad = sysData.cpuPercent >= 75 || sysData.memPercent >= 85;
    const ecoActive =
      powerMode === 'eco' || (powerMode === 'auto' && (aiBusy || highLoad));
    lastEcoActive = ecoActive;

    const helperStats = getHelperSelfStats();

    // Update tray label — reflects ALL running AI sessions or clean normal CPU/RAM mode
    const runningCount = orcaData.summary.runningSessionsCount || orcaData.summary.workingCount || 0;
    const nextSummary =
      orcaData.summary.workingCount > 0
        ? `AI Sessions: ${orcaData.summary.workingCount} working (${runningCount} running) · ${orcaData.summary.aiRamGb} GB`
        : runningCount > 0
          ? `AI Sessions: ${runningCount} running · ${orcaData.summary.aiRamGb} GB`
          : orcaData.connected && orcaData.workspaceName
            ? `AI (${orcaData.workspaceName}): Standby`
            : 'Mode: Normal CPU / RAM Monitor';
    if (nextSummary !== lastOrcaSummaryLabel) {
      lastOrcaSummaryLabel = nextSummary;
      if (tray) tray.setContextMenu(buildTrayMenu());
    }

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('telemetry:update', {
        ...sysData,
        orca: orcaData,
        helperStats,
        powerMode,
        ecoActive,
      });
    }
  } catch {
    // keep adaptive loop alive
  } finally {
    samplingInFlight = false;
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
      scheduleNextSample(computeNextPollMs(lastEcoActive));
    }
  }
}

function startTelemetryLoop() {
  pushTelemetrySample();
}

async function selectOrcaWorkspaceDialog() {
  const result = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Select Orca-Agent Workspace Folder',
    properties: ['openDirectory'],
    defaultPath: orcaMonitor?.workspacePath || undefined,
  });
  if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
    return { ok: false, canceled: true, workspacePath: orcaMonitor?.workspacePath || null };
  }
  const chosen = result.filePaths[0];
  if (orcaMonitor.setWorkspacePath(chosen)) {
    saveAppState({ orcaWorkspacePath: chosen });
    scheduleNextSample(100);
    return { ok: true, workspacePath: chosen };
  }
  return { ok: false, error: 'Unable to open selected folder.' };
}

function registerIpc() {
  ipcMain.on('window:set-ignore-mouse', (event, ignore, options) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return;
    if (isClickThroughLocked) {
      win.setIgnoreMouseEvents(true, { forward: true });
      return;
    }
    win.setIgnoreMouseEvents(Boolean(ignore), options || { forward: true });
  });

  ipcMain.on('window:move', (event, { x, y }) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return;
    const clamped = clampToDisplays(x, y);
    win.setPosition(clamped.x, clamped.y, false);
  });

  ipcMain.on('window:set-hud-state', (_event, next) => {
    const prevOpen = hudState.hudOpen;
    hudState = {
      hudOpen: Boolean(next?.hudOpen),
      activeTab: String(next?.activeTab || 'orca'),
    };
    // Trigger an immediate fresh sample when user opens the HUD
    if (hudState.hudOpen && !prevOpen) {
      scheduleNextSample(80);
    }
  });

  ipcMain.handle('window:get-bounds', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) return null;
    return win.getBounds();
  });

  ipcMain.handle('screen:get-work-area', () => {
    return screen.getPrimaryDisplay().workArea;
  });

  ipcMain.on('window:reset-position', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const pos = getDefaultPosition();
    mainWindow.setPosition(pos.x, pos.y);
    saveWindowPosition(pos.x, pos.y);
  });

  ipcMain.on('window:set-always-on-top', (_event, enabled) => {
    applyAlwaysOnTop(mainWindow, Boolean(enabled));
    if (tray) tray.setContextMenu(buildTrayMenu());
  });

  ipcMain.handle('app:get-auto-launch', () => {
    return getAutoLaunchEnabled(app);
  });

  ipcMain.handle('app:set-auto-launch', (_event, enabled) => {
    const active = setAutoLaunchEnabled(app, Boolean(enabled));
    if (tray) tray.setContextMenu(buildTrayMenu());
    return active;
  });

  ipcMain.handle('app:get-version', () => app.getVersion());

  ipcMain.handle('app:check-updates', async () => {
    return runUpdateCheck(false);
  });

  ipcMain.handle('app:download-update', async (_event, { downloadUrl, assetName }) => {
    return performDirectDownload(downloadUrl, assetName);
  });

  ipcMain.handle('app:open-external', (_event, url) => {
    if (isTrustedRepoUrl(url)) {
      return shell.openExternal(url);
    }
    return false;
  });

  ipcMain.handle('app:get-custom-units', () => {
    customUnitsCache = loadCustomUnits();
    if (tray) tray.setContextMenu(buildTrayMenu());
    return customUnitsCache;
  });

  ipcMain.handle('app:open-custom-units-folder', async () => {
    const dir = ensureCustomUnitsDir();
    await shell.openPath(dir);
    return dir;
  });

  ipcMain.handle('orca:select-workspace', () => selectOrcaWorkspaceDialog());

  ipcMain.handle('orca:open-workspace', async () => {
    if (
      orcaMonitor?.workspacePath &&
      fs.existsSync(orcaMonitor.workspacePath) &&
      fs.statSync(orcaMonitor.workspacePath).isDirectory()
    ) {
      await shell.openPath(orcaMonitor.workspacePath);
      return true;
    }
    return false;
  });

  ipcMain.handle('orca:refresh', async () => {
    scheduleNextSample(30);
    return orcaMonitor?.lastSnapshot || null;
  });

  ipcMain.handle('power:get-mode', () => powerMode);
  ipcMain.handle('power:set-mode', (_event, mode) => setPowerModeFromMain(mode));

  ipcMain.on('app:unit-changed', (_event, unitId) => {
    setActiveUnitFromMain(unitId);
  });

  ipcMain.on('app:notify', (_event, { title, body }) => {
    if (Notification.isSupported()) {
      new Notification({ title: String(title || 'Orca Agent'), body: String(body || '') }).show();
    }
  });

  ipcMain.on('app:quit', () => {
    app.quit();
  });
}

async function performDirectDownload(downloadUrl, assetName) {
  if (isDownloadingUpdate) {
    return { ok: false, error: 'An update download is already in progress.' };
  }
  if (
    typeof downloadUrl !== 'string' ||
    !/^https:\/\/github\.com\/yogacheung\/desktop-helper\/releases\/download\//i.test(downloadUrl)
  ) {
    return { ok: false, error: 'Invalid GitHub release download URL' };
  }
  const safeName = path.basename(String(assetName || 'orca-agent-update'));
  const ext = path.extname(safeName).toLowerCase();
  if (!ALLOWED_INSTALLER_EXTS.has(ext)) {
    return { ok: false, error: 'Unsupported installer file type' };
  }
  const downloadsDir = path.resolve(app.getPath('downloads'));
  const destPath = path.resolve(downloadsDir, safeName);
  if (path.dirname(destPath) !== downloadsDir) {
    return { ok: false, error: 'Invalid destination path' };
  }

  isDownloadingUpdate = true;
  try {
    const res = await downloadUpdateFile(downloadUrl, destPath, (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:update-progress', { ...progress, assetName: safeName });
      }
    });
    if (res.ok) {
      const openErr = await shell.openPath(destPath);
      if (openErr) {
        shell.showItemInFolder(destPath);
      }
      if (Notification.isSupported()) {
        new Notification({
          title: 'Update Downloaded',
          body: openErr
            ? `Saved to Downloads: ${safeName}`
            : `Saved to Downloads and opened: ${safeName}`,
        }).show();
      }
    }
    return res;
  } catch (err) {
    return { ok: false, error: err.message || 'Download failed' };
  } finally {
    isDownloadingUpdate = false;
  }
}

async function runUpdateCheck(notifyWhenUpToDate = false) {
  if (updateCheckInFlight) return updateCheckInFlight;
  updateCheckInFlight = (async () => {
    const result = await checkForGithubUpdate(app.getVersion(), process.platform, process.arch);
    latestUpdateResult = result;
    if (tray) tray.setContextMenu(buildTrayMenu());
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('app:update-status', result);
    }
    if (result.ok && result.hasUpdate && Notification.isSupported()) {
      new Notification({
        title: `Update Available: v${result.latestVersion}`,
        body: result.assetName
          ? `Ready for ${process.platform}: ${result.assetName}`
          : 'Click the update badge in the HUD to download from GitHub.',
      }).show();
    } else if (notifyWhenUpToDate && Notification.isSupported()) {
      new Notification({
        title: 'Orca Agent',
        body: result.ok
          ? `You are up to date (v${result.currentVersion}).`
          : `Update check failed: ${result.error}`,
      }).show();
    }
    return result;
  })();

  try {
    return await updateCheckInFlight;
  } finally {
    updateCheckInFlight = null;
  }
}

// Single-instance lock for clean cross-platform behavior
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.show();
      sendCommand('toggle-hud');
    }
  });

  app.whenReady().then(() => {
    if (process.platform === 'darwin' && app.dock) {
      app.dock.hide();
    }
    // Deny unexpected browser permission requests (camera, mic, notifications via web, geolocation)
    if (session?.defaultSession?.setPermissionRequestHandler) {
      session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
        callback(false);
      });
    }
    const savedState = loadAppState();
    if (VALID_POWER_MODES.has(savedState.powerMode)) {
      powerMode = savedState.powerMode;
    }
    orcaMonitor = new OrcaMonitor({
      preferredPaths: savedState.orcaWorkspacePath ? [savedState.orcaWorkspacePath] : [],
    });

    registerIpc();
    createMainWindow();
    createTray();
    startTelemetryLoop();

    // Silent GitHub Release update check 6 seconds after launch
    setTimeout(() => {
      runUpdateCheck(false).catch(() => {});
    }, 6000);

    globalShortcut.register('CommandOrControl+Shift+G', () => {
      sendCommand('toggle-hud');
    });
  });

  app.on('will-quit', () => {
    if (monitorTimer) clearTimeout(monitorTimer);
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
