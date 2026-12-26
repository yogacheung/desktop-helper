const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const MAX_SPRITE_BYTES = 8 * 1024 * 1024; // 8 MB safety limit
const ALLOWED_EXTS = new Set(['.png', '.webp']);

function hasValidImageSignature(buf, ext) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return false;
  if (ext === '.png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === '.webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

function getCustomUnitsDir() {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    const primary = path.join(appData, 'orca-agent', 'custom-units');
    const legacy = path.join(appData, 'gundam-desktop-helper', 'custom-units');
    return !fs.existsSync(primary) && fs.existsSync(legacy) ? legacy : primary;
  }
  const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  const primary = path.join(configHome, 'orca-agent', 'custom-units');
  const legacy = path.join(configHome, 'gundam-desktop-helper', 'custom-units');
  return !fs.existsSync(primary) && fs.existsSync(legacy) ? legacy : primary;
}

function sanitizeUnitId(filename) {
  const base = path.basename(filename, path.extname(filename));
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return `custom_${slug || 'unit'}`;
}

function formatDisplayName(filename) {
  const base = path.basename(filename, path.extname(filename));
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
    .slice(0, 28) || 'Custom Unit';
}

/**
 * Loads user-dropped transparent PNG/WebP sprites from the custom-units directory.
 * Returns sanitized unit descriptors with data URLs compatible with strict CSP (img-src 'self' data:).
 */
function loadCustomUnits(dirPath = getCustomUnitsDir()) {
  const units = [];
  if (!fs.existsSync(dirPath)) {
    return units;
  }

  let entries = [];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return units;
  }

  const seenIds = new Set();

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) continue;

    const fullPath = path.join(dirPath, entry.name);
    try {
      const stat = fs.statSync(fullPath);
      if (stat.size <= 0 || stat.size > MAX_SPRITE_BYTES) continue;

      const rawBytes = fs.readFileSync(fullPath);
      if (!hasValidImageSignature(rawBytes, ext)) continue;

      let id = sanitizeUnitId(entry.name);
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${sanitizeUnitId(entry.name)}_${suffix}`;
        suffix += 1;
      }
      seenIds.add(id);

      const mime = ext === '.webp' ? 'image/webp' : 'image/png';
      const dataUrl = `data:${mime};base64,${rawBytes.toString('base64')}`;
      const name = formatDisplayName(entry.name);
      const code = name
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 6) || 'CUSTOM';

      units.push({
        id,
        code,
        name,
        fullName: `${name} (Custom)`,
        pilot: 'Custom Drop-In',
        isCustom: true,
        accent: '#38BDF8',
        secondary: '#F59E0B',
        beamPrimary: '#38BDF8',
        beamSecondary: '#F59E0B',
        saberColor: '#22D3EE',
        shieldColor: [56, 189, 248],
        wingsColor: [56, 189, 248],
        wingsCore: [224, 242, 254],
        podBody: '#1E293B',
        podTrim: '#38BDF8',
        podStripe: '#F59E0B',
        sprites: {
          idle: dataUrl,
          patrol: dataUrl,
          full_burst: dataUrl,
          beam_shield: dataUrl,
          sleep: dataUrl,
        },
        quips: [
          `${name} online and ready!`,
          'Custom unit telemetry nominal.',
          'All systems green!',
        ],
      });
    } catch {
      // skip unreadable files
    }
  }

  return units;
}

function ensureCustomUnitsDir(dirPath = getCustomUnitsDir()) {
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

module.exports = {
  getCustomUnitsDir,
  ensureCustomUnitsDir,
  loadCustomUnits,
  sanitizeUnitId,
  formatDisplayName,
};
