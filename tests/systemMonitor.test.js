const test = require('node:test');
const assert = require('node:assert/strict');
const { SystemMonitor } = require('../src/main/systemMonitor');
const { createStrikeFreedomTrayPng } = require('../src/main/trayIcon');
const { getAutoLaunchEnabled, setAutoLaunchEnabled } = require('../src/main/autoLaunch');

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
