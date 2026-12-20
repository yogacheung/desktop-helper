const zlib = require('node:zlib');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp RGBA PNG buffer of the Strike Freedom Gundam gold V-fin & emerald core emblem.
 * Works identically on macOS menu bar, Windows system tray, and Linux AppIndicator.
 */
function createStrikeFreedomTrayPng(size = 32) {
  const raw = Buffer.alloc(size * (size * 4 + 1), 0);

  const setPx = (x, y, r, g, b, a = 255) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= size || iy < 0 || iy >= size) return;
    const offset = iy * (size * 4 + 1) + 1 + ix * 4;
    const alpha = a / 255;
    const prevA = raw[offset + 3] / 255;
    const outA = alpha + prevA * (1 - alpha);
    if (outA <= 0) return;
    raw[offset] = Math.round((r * alpha + raw[offset] * prevA * (1 - alpha)) / outA);
    raw[offset + 1] = Math.round((g * alpha + raw[offset + 1] * prevA * (1 - alpha)) / outA);
    raw[offset + 2] = Math.round((b * alpha + raw[offset + 2] * prevA * (1 - alpha)) / outA);
    raw[offset + 3] = Math.round(outA * 255);
  };

  const drawSegment = (x0, y0, x1, y1, thickness, color) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      for (let dy = -thickness; dy <= thickness; dy += 1) {
        for (let dx = -thickness; dx <= thickness; dx += 1) {
          if (dx * dx + dy * dy <= thickness * thickness) {
            setPx(cx + dx, cy + dy, color[0], color[1], color[2], color[3]);
          }
        }
      }
    }
  };

  const cx = size / 2;
  const cy = size / 2 + size * 0.08;

  // Deep navy circular crest background
  const rad = size * 0.44;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x - cx, y - size / 2);
      if (d <= rad) {
        setPx(x, y, 23, 37, 84, 240);
      } else if (d <= rad + 1.2) {
        setPx(x, y, 56, 189, 248, 220);
      }
    }
  }

  // Iconic Strike Freedom double gold V-fin
  const gold = [251, 191, 36, 255];
  const brightGold = [254, 240, 138, 255];
  // Outer long V-fin
  drawSegment(cx, cy + 2, cx - size * 0.36, cy - size * 0.28, 1.5, gold);
  drawSegment(cx, cy + 2, cx + size * 0.36, cy - size * 0.28, 1.5, gold);
  // Inner upper V-fin
  drawSegment(cx, cy, cx - size * 0.22, cy - size * 0.34, 1.1, brightGold);
  drawSegment(cx, cy, cx + size * 0.22, cy - size * 0.34, 1.1, brightGold);

  // Crimson forehead gem + emerald sensor dot
  drawSegment(cx, cy + 1, cx, cy - 3, 2.0, [220, 38, 38, 255]);
  drawSegment(cx, cy + 5, cx - 4, cy + 6, 1.1, [52, 211, 153, 255]);
  drawSegment(cx, cy + 5, cx + 4, cy + 6, 1.1, [52, 211, 153, 255]);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

module.exports = { createStrikeFreedomTrayPng };
