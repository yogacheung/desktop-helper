const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('strikeFreedomAPI', {
  platform: process.platform,
  setIgnoreMouseEvents: (ignore, options = { forward: true }) => {
    ipcRenderer.send('window:set-ignore-mouse', ignore, options);
  },
  moveWindow: (x, y) => {
    ipcRenderer.send('window:move', { x: Math.round(x), y: Math.round(y) });
  },
  setHudState: (hudOpen, activeTab) => {
    ipcRenderer.send('window:set-hud-state', { hudOpen: Boolean(hudOpen), activeTab: String(activeTab || 'orca') });
  },
  getWindowBounds: () => ipcRenderer.invoke('window:get-bounds'),
  getWorkArea: () => ipcRenderer.invoke('screen:get-work-area'),
  resetPosition: () => ipcRenderer.send('window:reset-position'),
  setAlwaysOnTop: (enabled) => ipcRenderer.send('window:set-always-on-top', Boolean(enabled)),
  getAutoLaunch: () => ipcRenderer.invoke('app:get-auto-launch'),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('app:set-auto-launch', Boolean(enabled)),
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  checkForUpdates: () => ipcRenderer.invoke('app:check-updates'),
  downloadUpdate: (downloadUrl, assetName) =>
    ipcRenderer.invoke('app:download-update', { downloadUrl, assetName }),
  openExternalUrl: (url) => ipcRenderer.invoke('app:open-external', String(url || '')),
  getCustomUnits: () => ipcRenderer.invoke('app:get-custom-units'),
  openCustomUnitsFolder: () => ipcRenderer.invoke('app:open-custom-units-folder'),
  notifyUnitChanged: (unitId) => ipcRenderer.send('app:unit-changed', String(unitId || 'strike_freedom')),
  selectOrcaWorkspace: () => ipcRenderer.invoke('orca:select-workspace'),
  openOrcaWorkspace: () => ipcRenderer.invoke('orca:open-workspace'),
  refreshOrcaNow: () => ipcRenderer.invoke('orca:refresh'),
  getPowerMode: () => ipcRenderer.invoke('power:get-mode'),
  setPowerMode: (mode) => ipcRenderer.invoke('power:set-mode', String(mode || 'auto')),
  notify: (title, body) => ipcRenderer.send('app:notify', { title, body }),
  quit: () => ipcRenderer.send('app:quit'),
  onTelemetry: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('telemetry:update', handler);
    return () => ipcRenderer.removeListener('telemetry:update', handler);
  },
  onCommand: (callback) => {
    const handler = (_event, cmd) => callback(cmd);
    ipcRenderer.on('app:command', handler);
    return () => ipcRenderer.removeListener('app:command', handler);
  },
  onUpdateStatus: (callback) => {
    const handler = (_event, info) => callback(info);
    ipcRenderer.on('app:update-status', handler);
    return () => ipcRenderer.removeListener('app:update-status', handler);
  },
  onUpdateProgress: (callback) => {
    const handler = (_event, progress) => callback(progress);
    ipcRenderer.on('app:update-progress', handler);
    return () => ipcRenderer.removeListener('app:update-progress', handler);
  },
});
