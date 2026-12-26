const test = require('node:test');
const assert = require('node:assert/strict');
const { SystemMonitor } = require('../src/main/systemMonitor');
const { createStrikeFreedomTrayPng } = require('../src/main/trayIcon');
const { getAutoLaunchEnabled, setAutoLaunchEnabled } = require('../src/main/autoLaunch');
const { resolveUnitReaction } = require('../src/renderer/reactiveEngine');
const { compareSemver, matchReleaseAsset, isTrustedDownloadUrl } = require('../src/main/updater');
const { getCharacterCatalog } = require('../src/shared/characterCatalog');
const { loadCustomUnits, sanitizeUnitId } = require('../src/main/customUnits');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('SystemMonitor returns valid cross-platform CPU, RAM, and metadata', async () => {
  const monitor = new SystemMonitor();
  const sample = await monitor.sample();

  assert.equal(typeof sample.timestamp, 'number');
  assert.ok(['macOS', 'Linux', 'Windows'].includes(sample.platform) || sample.platform.length > 0);
  assert.ok(sample.cpuCores >= 1);
  assert.ok(sample.cpuPercent >= 0 && sample.cpuPercent <= 100);
  assert.ok(sample.memPercent >= 0 && sample.memPercent <= 100);
  assert.ok(sample.memTotalGb > 0);
  assert.ok(sample.memUsedGb >= 0);
  assert.ok(sample.uptimeSec >= 0);
});

test('createStrikeFreedomTrayPng generates a valid PNG signature and dimensions', () => {
  const buf = createStrikeFreedomTrayPng(32);
  assert.ok(Buffer.isBuffer(buf));
  // Standard PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  assert.deepEqual(Array.from(buf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
  // Width and height in IHDR chunk
  assert.equal(buf.readUInt32BE(16), 32);
  assert.equal(buf.readUInt32BE(20), 32);
});

test('autoLaunch toggles openAtLogin cleanly via Electron app API', () => {
  let state = false;
  const mockApp = {
    getLoginItemSettings: () => ({ openAtLogin: state }),
    setLoginItemSettings: (opts) => {
      state = Boolean(opts.openAtLogin);
    },
  };

  assert.equal(getAutoLaunchEnabled(mockApp), false);
  assert.equal(setAutoLaunchEnabled(mockApp, true), true);
  assert.equal(getAutoLaunchEnabled(mockApp), true);
  assert.equal(setAutoLaunchEnabled(mockApp, false), false);
});

test('resolveUnitReaction triggers distinct animations per Gundam for idle, CPU, and RAM states', () => {
  // Moderate CPU (50%): X20A -> dragoon_orbit, X19A -> patrol, ORB-01 -> radar_scan
  assert.equal(resolveUnitReaction('strike_freedom', { cpuPercent: 50, memPercent: 45 }, 0).mode, 'dragoon_orbit');
  assert.equal(resolveUnitReaction('infinite_justice', { cpuPercent: 50, memPercent: 45 }, 0).mode, 'patrol');
  assert.equal(resolveUnitReaction('akatsuki', { cpuPercent: 50, memPercent: 45 }, 0).mode, 'radar_scan');

  // High CPU (78%): X20A -> full_burst, X19A -> beam_saber, ORB-01 -> dragoon_orbit
  assert.equal(resolveUnitReaction('strike_freedom', { cpuPercent: 78, memPercent: 50 }, 0).mode, 'full_burst');
  assert.equal(resolveUnitReaction('infinite_justice', { cpuPercent: 78, memPercent: 50 }, 0).mode, 'beam_saber');
  assert.equal(resolveUnitReaction('akatsuki', { cpuPercent: 78, memPercent: 50 }, 0).mode, 'dragoon_orbit');

  // Elevated RAM (74%) -> X19A evasive barrel_roll; High RAM (86%) -> all raise shields
  assert.equal(resolveUnitReaction('infinite_justice', { cpuPercent: 20, memPercent: 74 }, 0).mode, 'barrel_roll');
  assert.equal(resolveUnitReaction('strike_freedom', { cpuPercent: 20, memPercent: 86 }, 0).mode, 'beam_shield');
  assert.equal(resolveUnitReaction('akatsuki', { cpuPercent: 20, memPercent: 86 }, 0).mode, 'beam_shield');

  // Extended low-load idle (60s, 5% CPU) -> sleep standby
  assert.equal(resolveUnitReaction('strike_freedom', { cpuPercent: 5, memPercent: 40 }, 60).mode, 'sleep');
  assert.equal(resolveUnitReaction('infinite_justice', { cpuPercent: 5, memPercent: 40 }, 60).mode, 'sleep');
  assert.equal(resolveUnitReaction('akatsuki', { cpuPercent: 5, memPercent: 40 }, 60).mode, 'sleep');
});

test('updater compares semver tags and matches OS/arch GitHub release assets', () => {
  assert.equal(compareSemver('v1.1.0', '1.0.2'), 1);
  assert.equal(compareSemver('v1.0.2', '1.0.2'), 0);
  assert.equal(compareSemver('v1.0.1', '1.1.0'), -1);
  assert.equal(compareSemver('1.5.0', '1.5.0-beta.1'), 1);

  const sampleAssets = [
    { name: 'Gundam.Desktop.Helper-1.4.0-arm64.dmg', browser_download_url: 'https://github.com/yogacheung/desktop-helper/releases/download/v1.4.0/mac-arm64.dmg' },
    { name: 'Gundam.Desktop.Helper-1.4.0-arm64.dmg.blockmap', browser_download_url: 'https://example.com/blockmap' },
    { name: 'Gundam.Desktop.Helper-1.4.0.dmg', browser_download_url: 'https://github.com/yogacheung/desktop-helper/releases/download/v1.4.0/mac-x64.dmg' },
    { name: 'Gundam.Desktop.Helper.Setup.1.4.0.exe', browser_download_url: 'https://github.com/yogacheung/desktop-helper/releases/download/v1.4.0/win.exe' },
    { name: 'Gundam.Desktop.Helper-1.4.0.AppImage', browser_download_url: 'https://github.com/yogacheung/desktop-helper/releases/download/v1.4.0/linux.AppImage' },
    { name: 'latest-mac.yml', browser_download_url: 'https://github.com/yogacheung/desktop-helper/releases/download/v1.4.0/latest-mac.yml' },
  ];

  assert.equal(matchReleaseAsset(sampleAssets, 'darwin', 'arm64').name, 'Gundam.Desktop.Helper-1.4.0-arm64.dmg');
  assert.equal(matchReleaseAsset(sampleAssets, 'darwin', 'x64').name, 'Gundam.Desktop.Helper-1.4.0.dmg');
  assert.equal(matchReleaseAsset(sampleAssets, 'win32', 'x64').name, 'Gundam.Desktop.Helper.Setup.1.4.0.exe');
  assert.equal(matchReleaseAsset(sampleAssets, 'linux', 'x64').name, 'Gundam.Desktop.Helper-1.4.0.AppImage');
});

test('human characters (Kira & Lacus) have distinct reactive animations', () => {
  assert.equal(resolveUnitReaction('kira', { cpuPercent: 80, memPercent: 40 }, 0).mode, 'overdrive');
  assert.equal(resolveUnitReaction('lacus', { cpuPercent: 80, memPercent: 40 }, 0).mode, 'full_burst');
  assert.equal(resolveUnitReaction('lacus', { cpuPercent: 45, memPercent: 40 }, 0).mode, 'dragoon_orbit');
});

test('characterCatalog provides character-appropriate animations for Gundams and human pilots', () => {
  const sf = getCharacterCatalog('strike_freedom');
  const lacus = getCharacterCatalog('lacus');
  const kira = getCharacterCatalog('kira');

  assert.equal(sf.title, 'ZGMF-X20A Strike Freedom');
  assert.ok(sf.animations.some((a) => a.trayLabel.includes('DRAGOON')));

  assert.equal(lacus.title, 'Lacus Clyne & Pink Haro');
  assert.ok(lacus.animations.some((a) => a.trayLabel.includes('Song of Courage')));
  assert.ok(lacus.animations.some((a) => a.trayLabel.includes('Pink Haro')));
  assert.ok(!lacus.animations.some((a) => /Beam Saber|MX2200|DRAGOON/i.test(a.trayLabel)));

  assert.equal(kira.title, 'Kira Yamato (Commander)');
  assert.ok(kira.animations.some((a) => a.trayLabel.includes('SEED Focus')));
  assert.ok(!kira.animations.some((a) => /Beam Saber|DRAGOON/i.test(a.trayLabel)));
});

test('Destiny Gundam has official catalog animations and reactive profile', () => {
  const destiny = getCharacterCatalog('destiny');
  assert.equal(destiny.title, 'ZGMF-X42S Destiny Gundam');
  assert.ok(destiny.animations.some((a) => a.trayLabel.includes('Arondight')));
  assert.equal(resolveUnitReaction('destiny', { cpuPercent: 78, memPercent: 45 }, 0).mode, 'beam_saber');
  assert.equal(resolveUnitReaction('destiny', { cpuPercent: 20, memPercent: 76 }, 0).mode, 'barrel_roll');
});

test('isTrustedDownloadUrl enforces HTTPS and GitHub release host allowlist', () => {
  assert.equal(isTrustedDownloadUrl('https://github.com/yogacheung/desktop-helper/releases/download/v1.3.0/app.dmg'), true);
  assert.equal(isTrustedDownloadUrl('https://objects.githubusercontent.com/github-production-release-asset-2e65be/app.dmg'), true);
  assert.equal(isTrustedDownloadUrl('http://github.com/yogacheung/desktop-helper/releases/download/v1.3.0/app.dmg'), false);
  assert.equal(isTrustedDownloadUrl('https://evil.example.com/malware.exe'), false);
});

test('customUnits safely loads PNG sprites and ignores non-image files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gundam-custom-test-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'Wing Zero.png'), createStrikeFreedomTrayPng(32));
    fs.writeFileSync(path.join(tmpDir, 'notes.txt'), 'ignore me');

    assert.equal(sanitizeUnitId('Wing Zero.png'), 'custom_wing_zero');
    const loaded = loadCustomUnits(tmpDir);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, 'custom_wing_zero');
    assert.equal(loaded[0].name, 'Wing Zero');
    assert.ok(loaded[0].sprites.idle.startsWith('data:image/png;base64,'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
