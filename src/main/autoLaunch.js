const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const LINUX_AUTOSTART_FILENAME = 'orca-agent.desktop';
const LEGACY_AUTOSTART_FILENAME = 'gundam-desktop-helper.desktop';

function getLinuxAutostartPath() {
  const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(configHome, 'autostart', LINUX_AUTOSTART_FILENAME);
}

/**
 * Cross-platform Start on Login reader (macOS, Windows, Linux).
 */
function getAutoLaunchEnabled(app) {
  if (process.platform === 'linux') {
    return fs.existsSync(getLinuxAutostartPath());
  }
  if (app && typeof app.getLoginItemSettings === 'function') {
    return Boolean(app.getLoginItemSettings().openAtLogin);
  }
  return false;
}

/**
 * Cross-platform Start on Login writer (macOS, Windows, Linux).
 * - macOS / Windows: native Electron app.setLoginItemSettings
 * - Linux: standard XDG ~/.config/autostart/*.desktop entry
 */
function setAutoLaunchEnabled(app, enabled) {
  const want = Boolean(enabled);

  if (process.platform === 'linux') {
    const filePath = getLinuxAutostartPath();
    if (want) {
      const rawExecPath = String(process.env.APPIMAGE || process.execPath || '');
      const safeExecPath = rawExecPath.replace(/[\r\n]/g, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const desktopEntry = [
        '[Desktop Entry]',
        'Type=Application',
        'Version=1.0',
        'Name=Orca Agent',
        'Comment=Cross-platform Orca Agent desktop companion and local AI/system monitor',
        `Exec="${safeExecPath}"`,
        'Terminal=false',
        'X-GNOME-Autostart-enabled=true',
        '',
      ].join('\n');
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, desktopEntry, 'utf8');
    } else {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      const legacyPath = path.join(path.dirname(filePath), LEGACY_AUTOSTART_FILENAME);
      if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
    }
    return getAutoLaunchEnabled(app);
  }

  if (app && typeof app.setLoginItemSettings === 'function') {
    const settings = {
      openAtLogin: want,
      openAsHidden: false,
    };
    if (process.platform === 'win32') {
      settings.path = process.execPath;
      settings.args = [];
    }
    app.setLoginItemSettings(settings);
    return Boolean(app.getLoginItemSettings().openAtLogin);
  }

  return false;
}

module.exports = {
  getAutoLaunchEnabled,
  setAutoLaunchEnabled,
  getLinuxAutostartPath,
};
