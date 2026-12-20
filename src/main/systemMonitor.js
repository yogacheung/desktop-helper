const os = require('node:os');

let si = null;
try {
  si = require('systeminformation');
} catch {
  si = null;
}

/**
 * Pure Node.js CPU delta calculator (fast, zero-spawn fallback & primary CPU ticker).
 */
function readCpuTimes() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    const t = cpu.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.idle + t.irq;
  }
  return { idle, total, cores: cpus.length, model: cpus[0]?.model || 'Unknown CPU' };
}

class SystemMonitor {
  constructor() {
    this.prevCpu = readCpuTimes();
    this.slowCache = {
      diskPercent: null,
      diskUsedGb: null,
      diskTotalGb: null,
      netRxSec: 0,
      netTxSec: 0,
      batteryPercent: null,
      batteryCharging: false,
      hasBattery: false,
      cpuTemp: null,
      topProcesses: [],
    };
    this.tickCount = 0;
    this.pollingSlow = false;
    this.pollingMedium = false;
  }

  getPlatformLabel() {
    if (process.platform === 'darwin') return 'macOS';
    if (process.platform === 'win32') return 'Windows';
    if (process.platform === 'linux') return 'Linux';
    return process.platform;
  }

  getCpuPercent() {
    const current = readCpuTimes();
    const idleDiff = current.idle - this.prevCpu.idle;
    const totalDiff = current.total - this.prevCpu.total;
    this.prevCpu = current;

    if (totalDiff <= 0) return 0;
    const usage = (1 - idleDiff / totalDiff) * 100;
    return Math.max(0, Math.min(100, Math.round(usage * 10) / 10));
  }

  async refreshMediumMetrics() {
    if (!si || this.pollingMedium) return;
    this.pollingMedium = true;
    try {
      const [netData, procData] = await Promise.allSettled([
        si.networkStats(),
        si.processes(),
      ]);

      if (netData.status === 'fulfilled' && Array.isArray(netData.value) && netData.value.length > 0) {
        let rx = 0;
        let tx = 0;
        for (const iface of netData.value) {
          if (typeof iface.rx_sec === 'number' && iface.rx_sec > 0) rx += iface.rx_sec;
          if (typeof iface.tx_sec === 'number' && iface.tx_sec > 0) tx += iface.tx_sec;
        }
        this.slowCache.netRxSec = Math.round(rx);
        this.slowCache.netTxSec = Math.round(tx);
      }

      if (procData.status === 'fulfilled' && procData.value && Array.isArray(procData.value.list)) {
        const sorted = procData.value.list
          .filter((p) => p && p.name && typeof p.cpu === 'number' && p.cpu > 0.2)
          .sort((a, b) => b.cpu - a.cpu)
          .slice(0, 3)
          .map((p) => ({
            name: String(p.name).replace(/\.exe$/i, '').slice(0, 16),
            cpu: Math.round(p.cpu * 10) / 10,
          }));
        this.slowCache.topProcesses = sorted;
      }
    } catch {
      // keep last known values
    } finally {
      this.pollingMedium = false;
    }
  }

  async refreshSlowMetrics() {
    if (!si || this.pollingSlow) return;
    this.pollingSlow = true;
    try {
      const [fsData, batteryData] = await Promise.allSettled([
        si.fsSize(),
        si.battery(),
      ]);

      if (fsData.status === 'fulfilled' && Array.isArray(fsData.value) && fsData.value.length > 0) {
        const primary =
          fsData.value.find((d) => d.mount === '/' || /^C:/i.test(d.mount)) ||
          fsData.value.find((d) => d.size > 0) ||
          fsData.value[0];
        if (primary && primary.size > 0) {
          this.slowCache.diskPercent = Math.round((primary.use || 0) * 10) / 10;
          this.slowCache.diskUsedGb = Math.round((primary.used / 1024 ** 3) * 10) / 10;
          this.slowCache.diskTotalGb = Math.round((primary.size / 1024 ** 3) * 10) / 10;
        }
      }

      if (batteryData.status === 'fulfilled' && batteryData.value) {
        const b = batteryData.value;
        this.slowCache.hasBattery = Boolean(b.hasBattery);
        this.slowCache.batteryPercent =
          typeof b.percent === 'number' && b.hasBattery ? Math.round(b.percent) : null;
        this.slowCache.batteryCharging = Boolean(b.isCharging);
      }
    } catch {
      // Keep last known metrics on transient OS query errors
    } finally {
      this.pollingSlow = false;
    }
  }

  async sample() {
    this.tickCount += 1;
    const cpuPercent = this.getCpuPercent();

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    let usedMem = totalMem - freeMem;
    let memPercent = totalMem > 0 ? (usedMem / totalMem) * 100 : 0;

    // On macOS/Linux, systeminformation.mem().active gives more accurate non-cached RAM usage
    if (si) {
      try {
        const memInfo = await si.mem();
        if (memInfo && memInfo.total > 0) {
          usedMem = memInfo.active || memInfo.used;
          memPercent = (usedMem / memInfo.total) * 100;
        }
      } catch {
        // fallback to os.totalmem / os.freemem
      }
    }

    // Refresh network & top processes every 2nd tick (~3s); disk & battery every 10th tick (~15s)
    if (this.tickCount === 1 || this.tickCount % 2 === 0) {
      await this.refreshMediumMetrics();
    }
    if (this.tickCount === 1 || this.tickCount % 10 === 0) {
      await this.refreshSlowMetrics();
    }

    const totalGb = Math.round((totalMem / 1024 ** 3) * 10) / 10;
    const usedGb = Math.round((usedMem / 1024 ** 3) * 10) / 10;

    return {
      timestamp: Date.now(),
      platform: this.getPlatformLabel(),
      hostname: os.hostname(),
      uptimeSec: Math.floor(os.uptime()),
      cpuCores: this.prevCpu.cores,
      cpuPercent,
      memPercent: Math.max(0, Math.min(100, Math.round(memPercent * 10) / 10)),
      memUsedGb: usedGb,
      memTotalGb: totalGb,
      diskPercent: this.slowCache.diskPercent,
      diskUsedGb: this.slowCache.diskUsedGb,
      diskTotalGb: this.slowCache.diskTotalGb,
      netRxSec: this.slowCache.netRxSec,
      netTxSec: this.slowCache.netTxSec,
      hasBattery: this.slowCache.hasBattery,
      batteryPercent: this.slowCache.batteryPercent,
      batteryCharging: this.slowCache.batteryCharging,
      topProcesses: this.slowCache.topProcesses,
      loadAvg1m: Math.round((os.loadavg()[0] || 0) * 100) / 100,
    };
  }
}

module.exports = { SystemMonitor };
