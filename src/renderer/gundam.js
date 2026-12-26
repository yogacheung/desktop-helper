/**
 * Gundam SEED Destiny Core Roster — Studio-Anime Sprite + 60 FPS Canvas VFX Engine
 * Units: ZGMF-X20A Strike Freedom, ZGMF-X19A Infinite Justice, ORB-01 Akatsuki
 * 11 Animations: idle, patrol, full_burst, dragoon_orbit, beam_shield, beam_saber,
 *                overdrive, radar_scan, barrel_roll, salute, sleep
 */

const ANIMATION_MODES = [
  'idle',
  'patrol',
  'full_burst',
  'dragoon_orbit',
  'beam_shield',
  'beam_saber',
  'overdrive',
  'radar_scan',
  'barrel_roll',
  'salute',
  'sleep',
];

const UNIT_ROSTER = {
  strike_freedom: {
    id: 'strike_freedom',
    code: 'X20A',
    name: 'Strike Freedom',
    fullName: 'ZGMF-X20A Strike Freedom Gundam',
    pilot: 'Kira Yamato',
    accent: '#22D3EE',
    secondary: '#F59E0B',
    beamPrimary: '#F472B6',
    beamSecondary: '#38BDF8',
    saberColor: '#22D3EE',
    shieldColor: [34, 211, 238],
    wingsColor: [34, 211, 238],
    wingsCore: [224, 242, 254],
    podBody: '#172554',
    podTrim: '#F59E0B',
    podStripe: '#2563EB',
    sprites: {
      idle: 'assets/sprites/sleep.png',
      patrol: 'assets/sprites/patrol.png',
      full_burst: 'assets/sprites/full_burst.png',
      beam_saber: 'assets/sprites/beam_shield.png',
      beam_shield: 'assets/sprites/beam_shield.png',
      overdrive: 'assets/sprites/beam_shield.png',
      sleep: 'assets/sprites/sleep.png',
    },
    quips: [
      'ZGMF-X20A Strike Freedom, systems green!',
      'Super DRAGOON telemetry nominal.',
      'Hyper-Deuterion engine at 100% output.',
      'Need a Full Burst? Trigger ⚡ anytime!',
    ],
  },
  infinite_justice: {
    id: 'infinite_justice',
    code: 'X19A',
    name: 'Infinite Justice',
    fullName: 'ZGMF-X19A Infinite Justice Gundam',
    pilot: 'Athrun Zala',
    accent: '#FB7185',
    secondary: '#34D399',
    beamPrimary: '#34D399',
    beamSecondary: '#FB7185',
    saberColor: '#FB7185',
    shieldColor: [52, 211, 153],
    wingsColor: [251, 113, 133],
    wingsCore: [255, 241, 242],
    podBody: '#881337',
    podTrim: '#E2E8F0',
    podStripe: '#FB7185',
    sprites: {
      idle: 'assets/sprites/ij_idle.png',
      patrol: 'assets/sprites/ij_combat.png',
      full_burst: 'assets/sprites/ij_combat.png',
      beam_saber: 'assets/sprites/ij_combat.png',
      beam_shield: 'assets/sprites/ij_idle.png',
      overdrive: 'assets/sprites/ij_combat.png',
      sleep: 'assets/sprites/ij_idle.png',
    },
    quips: [
      'ZGMF-X19A Infinite Justice, Fatum-01 ready!',
      'Athrun Zala, Infinite Justice launching!',
      'Super Lacerta beam sabers charged.',
      'Perimeter secured. Standing by for orders.',
    ],
  },
  destiny: {
    id: 'destiny',
    code: 'X42S',
    name: 'Destiny',
    fullName: 'ZGMF-X42S Destiny Gundam',
    pilot: 'Shinn Asuka',
    accent: '#F43F5E',
    secondary: '#38BDF8',
    beamPrimary: '#38BDF8',
    beamSecondary: '#F43F5E',
    saberColor: '#38BDF8',
    shieldColor: [56, 189, 248],
    wingsColor: [244, 63, 94],
    wingsCore: [255, 228, 230],
    podBody: '#1E293B',
    podTrim: '#F43F5E',
    podStripe: '#38BDF8',
    sprites: {
      idle: 'assets/sprites/destiny_idle.png',
      patrol: 'assets/sprites/destiny_combat.png',
      full_burst: 'assets/sprites/destiny_combat.png',
      beam_saber: 'assets/sprites/destiny_combat.png',
      beam_shield: 'assets/sprites/destiny_idle.png',
      overdrive: 'assets/sprites/destiny_combat.png',
      sleep: 'assets/sprites/destiny_idle.png',
    },
    quips: [
      'ZGMF-X42S Destiny Gundam, Shinn Asuka launching!',
      'Wings of Light & Mirage Colloid ready!',
      'Arondight Anti-Ship Sword locked and charged.',
      'No one can keep up with Destiny!',
    ],
  },
  akatsuki: {
    id: 'akatsuki',
    code: 'ORB-01',
    name: 'Akatsuki',
    fullName: 'ORB-01 Akatsuki Gundam (Shiranui)',
    pilot: 'Mu La Flaga',
    accent: '#FDE047',
    secondary: '#F59E0B',
    beamPrimary: '#FDE047',
    beamSecondary: '#FB923C',
    saberColor: '#FDE047',
    shieldColor: [251, 191, 36],
    wingsColor: [251, 191, 36],
    wingsCore: [255, 251, 235],
    podBody: '#B45309',
    podTrim: '#FDE047',
    podStripe: '#F59E0B',
    sprites: {
      idle: 'assets/sprites/akatsuki_idle.png',
      patrol: 'assets/sprites/akatsuki_combat.png',
      full_burst: 'assets/sprites/akatsuki_combat.png',
      beam_saber: 'assets/sprites/akatsuki_combat.png',
      beam_shield: 'assets/sprites/akatsuki_combat.png',
      overdrive: 'assets/sprites/akatsuki_combat.png',
      sleep: 'assets/sprites/akatsuki_idle.png',
    },
    quips: [
      'ORB-01 Akatsuki, Yata-no-Kagami mirror coating nominal!',
      'Making the impossible possible — Shiranui pack online!',
      'Golden DRAGOON turrets locked on target.',
      'Beam reflection field at maximum efficiency.',
    ],
  },
  kira: {
    id: 'kira',
    code: 'KIRA',
    name: 'Kira Yamato',
    fullName: 'Kira Yamato (Commander)',
    pilot: 'Strike Freedom Pilot',
    isHuman: true,
    accent: '#818CF8',
    secondary: '#38BDF8',
    beamPrimary: '#38BDF8',
    beamSecondary: '#A78BFA',
    saberColor: '#38BDF8',
    shieldColor: [129, 140, 248],
    wingsColor: [129, 140, 248],
    wingsCore: [238, 242, 255],
    podBody: '#1E3A8A',
    podTrim: '#FDE047',
    podStripe: '#38BDF8',
    sprites: {
      idle: 'assets/sprites/kira_idle.png',
      patrol: 'assets/sprites/kira_seed.png',
      full_burst: 'assets/sprites/kira_seed.png',
      beam_saber: 'assets/sprites/kira_seed.png',
      beam_shield: 'assets/sprites/kira_seed.png',
      overdrive: 'assets/sprites/kira_seed.png',
      radar_scan: 'assets/sprites/kira_seed.png',
      sleep: 'assets/sprites/kira_idle.png',
    },
    quips: [
      'Kira Yamato here — all systems look peaceful!',
      'Take a deep breath, we can handle any workload together.',
      'Strike Freedom is docked and ready if CPU spikes!',
      'Stay hydrated and keep up the great work!',
    ],
  },
  lacus: {
    id: 'lacus',
    code: 'LACUS',
    name: 'Lacus Clyne',
    fullName: 'Lacus Clyne & Pink Haro',
    pilot: 'Eternal Commander',
    isHuman: true,
    accent: '#F472B6',
    secondary: '#FDE047',
    beamPrimary: '#F472B6',
    beamSecondary: '#22D3EE',
    saberColor: '#F472B6',
    shieldColor: [244, 114, 182],
    wingsColor: [244, 114, 182],
    wingsCore: [255, 241, 242],
    podBody: '#F472B6',
    podTrim: '#FEF08A',
    podStripe: '#EC4899',
    sprites: {
      idle: 'assets/sprites/lacus_idle.png',
      patrol: 'assets/sprites/lacus_sing.png',
      full_burst: 'assets/sprites/lacus_sing.png',
      dragoon_orbit: 'assets/sprites/lacus_sing.png',
      salute: 'assets/sprites/lacus_sing.png',
      barrel_roll: 'assets/sprites/lacus_sing.png',
      beam_shield: 'assets/sprites/lacus_idle.png',
      overdrive: 'assets/sprites/lacus_sing.png',
      sleep: 'assets/sprites/lacus_idle.png',
    },
    quips: [
      'Lacus Clyne & Haro are cheering you on! ♪',
      'Pink Haro says: "CPU nominal! Good job, good job!"',
      'Remember to rest your eyes during long missions.',
      'May a gentle melody guide your focus today. ♫',
    ],
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

class StrikeFreedomRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.unitId = 'strike_freedom';
    this.unit = UNIT_ROSTER[this.unitId];
    this.mode = 'idle';
    this.previousMode = 'idle';
    this.modeTime = 0;
    this.time = 0;
    this.scale = 1.0;
    this.ecoMode = false;

    // Lazy sprite cache (only loads sprites for the active unit to minimize RAM/VRAM)
    this.spriteCache = {};
    this.podSprites = { sf: null, akatsuki: null, haro: null };
    this.afterimages = [];

    // Cross-fade sprite transition state
    this.currentSpriteSrc = this.resolveSpriteSrc('idle');
    this.ensureSprite(this.currentSpriteSrc);
    this.prevSpriteSrc = this.currentSpriteSrc;
    this.spriteBlend = 1.0;

    // Interactive / physics state
    this.isDragging = false;
    this.dragTilt = 0;
    this.targetDragTilt = 0;
    this.facing = 1;
    this.eyeLookX = 0;
    this.eyeLookY = 0;
    this.saluteTimer = 0;
    this.rollAngle = 0;

    // Smoothly interpolated VFX rig parameters
    this.rig = {
      wingsOfLight: 0.0, // Clean zero in idle so dark desktops stay crystal sharp!
      dragoonOrbit: 0.0,
      beamFire: 0.0,
      shieldAlpha: 0.0,
      saberAlpha: 0.0,
      overdriveAlpha: 0.0,
      radarAlpha: 0.0,
      sleepBlend: 0.0,
      leanAngle: 0.0,
      saluteBoost: 0.0,
    };

    this.particles = [];
    this.center = { x: 230, y: 132 };
    this.resize();
  }

  loadImage(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  ensureSprite(src) {
    if (!src) return null;
    if (!this.spriteCache[src]) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      this.spriteCache[src] = img;
    }
    return this.spriteCache[src];
  }

  evictUnusedSprites() {
    const keep = new Set([this.currentSpriteSrc]);
    if (this.spriteBlend < 1.0 && this.prevSpriteSrc) {
      keep.add(this.prevSpriteSrc);
    }
    for (const key of Object.keys(this.spriteCache)) {
      if (!keep.has(key)) {
        delete this.spriteCache[key];
      }
    }
  }

  setEcoMode(enabled) {
    const next = Boolean(enabled);
    if (this.ecoMode === next) return;
    this.ecoMode = next;
    if (next) {
      if (this.particles.length > 16) this.particles.length = 16;
      this.afterimages.length = 0;
      this.evictUnusedSprites();
    }
    this.resize();
  }

  registerUnit(unitDef) {
    if (!unitDef || !unitDef.id || !unitDef.sprites) return;
    UNIT_ROSTER[unitDef.id] = unitDef;
  }

  resolveSpriteSrc(mode) {
    const s = this.unit.sprites;
    if (s[mode]) return s[mode];
    if (mode === 'patrol' || mode === 'barrel_roll') return s.patrol || s.idle;
    if (mode === 'full_burst') return s.full_burst || s.idle;
    if (mode === 'beam_saber') return s.beam_saber || s.full_burst || s.idle;
    if (mode === 'overdrive') return s.overdrive || s.full_burst || s.idle;
    if (mode === 'beam_shield') return s.beam_shield || s.idle;
    if (mode === 'sleep') return s.sleep || s.idle;
    return s.idle;
  }

  setUnit(unitId) {
    if (!UNIT_ROSTER[unitId] || this.unitId === unitId) return;
    this.unitId = unitId;
    this.unit = UNIT_ROSTER[unitId];
    const nextSrc = this.resolveSpriteSrc(this.mode);
    this.ensureSprite(nextSrc);
    if (nextSrc !== this.currentSpriteSrc) {
      this.prevSpriteSrc = this.currentSpriteSrc;
      this.currentSpriteSrc = nextSrc;
      this.spriteBlend = 0.0;
    }
    this.evictUnusedSprites();
  }

  resize() {
    const nativeDpr = window.devicePixelRatio || 1;
    // Always preserve crisp Retina sharpness (up to 2x DPR); CPU savings come from low FPS scheduling
    const dpr = Math.min(nativeDpr, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || 460));
    const h = Math.max(240, Math.round(rect.height || 260));
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    this.center = { x: w * 0.5, y: h * 0.53 };
  }

  setMode(mode) {
    if (!ANIMATION_MODES.includes(mode)) return;
    if (this.mode !== mode) {
      this.previousMode = this.mode;
      this.mode = mode;
      this.modeTime = 0;
      if (mode === 'salute') this.saluteTimer = 2.4;
      if (mode === 'barrel_roll') this.rollAngle = 0;

      const nextSrc = this.resolveSpriteSrc(mode);
      this.ensureSprite(nextSrc);
      if (nextSrc !== this.currentSpriteSrc) {
        this.prevSpriteSrc = this.currentSpriteSrc;
        this.currentSpriteSrc = nextSrc;
        this.spriteBlend = 0.0;
      }
    }
  }

  triggerSalute() {
    if (this.mode !== 'salute') {
      this.previousMode = this.mode === 'sleep' ? 'idle' : this.mode;
    }
    this.setMode('salute');
    this.saluteTimer = 2.2;
  }

  setScale(scale) {
    this.scale = clamp(scale, 0.72, 1.25);
  }

  setDragging(dragging, vx = 0) {
    this.isDragging = dragging;
    this.targetDragTilt = dragging ? clamp(vx * 0.022, -0.32, 0.32) : 0;
  }

  setFacing(dir) {
    this.facing = dir < 0 ? -1 : 1;
  }

  setPointerLook(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left - this.center.x;
    const ly = clientY - rect.top - this.center.y;
    this.eyeLookX = clamp(lx / 150, -1, 1);
    this.eyeLookY = clamp(ly / 150, -1, 1);
  }

  hitTest(localX, localY) {
    const dx = (localX - this.center.x) / this.scale;
    const dy = (localY - this.center.y) / this.scale;
    const rx = this.mode === 'sleep' ? 88 : 132;
    const ry = 108;
    return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.0;
  }

  spawnParticle(p) {
    const maxParticles = this.ecoMode ? 16 : 80;
    if (this.particles.length >= maxParticles) this.particles.shift();
    this.particles.push(p);
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.12);
    this.time += clampedDt;
    this.modeTime += clampedDt;

    if (this.spriteBlend < 1.0) {
      this.spriteBlend = Math.min(1.0, this.spriteBlend + clampedDt * 5.2);
      if (this.spriteBlend >= 1.0) {
        this.evictUnusedSprites();
      }
    }

    if (this.mode === 'salute') {
      this.saluteTimer -= clampedDt;
      if (this.saluteTimer <= 0) {
        this.setMode(this.previousMode === 'salute' ? 'idle' : this.previousMode);
      }
    }

    if (this.mode === 'barrel_roll' || (this.unitId === 'destiny' && this.mode === 'patrol')) {
      this.rollAngle += clampedDt * (this.mode === 'barrel_roll' ? 4.6 : 2.6);
      // Record Speed Mirage / Destiny Mirage Colloid optical afterimage trail (skipped in Eco mode)
      if (!this.ecoMode) {
        const dashX = this.mode === 'barrel_roll' ? Math.sin(this.rollAngle) * 34 : Math.sin(this.rollAngle) * 14;
        const dashY = this.mode === 'barrel_roll' ? Math.sin(this.rollAngle * 2) * 14 : Math.cos(this.rollAngle) * 5;
        const dashRot = this.mode === 'barrel_roll' ? Math.cos(this.rollAngle) * 0.14 : this.rig.leanAngle * this.facing;
        const trailGap = this.unitId === 'destiny' ? 0.038 : 0.048;
        const maxGhosts = this.unitId === 'destiny' ? 5 : 4;
        if (this.afterimages.length === 0 || this.time - this.afterimages[this.afterimages.length - 1].t > trailGap) {
          this.afterimages.push({ x: dashX, y: dashY, rot: dashRot, t: this.time, alpha: 0.48 });
          if (this.afterimages.length > maxGhosts) this.afterimages.shift();
        }
      }
    } else {
      this.rollAngle = lerp(this.rollAngle, 0, 1 - Math.exp(-clampedDt * 8));
      if (this.afterimages.length > 0) this.afterimages.length = 0;
    }
    for (let i = this.afterimages.length - 1; i >= 0; i -= 1) {
      this.afterimages[i].alpha -= clampedDt * 1.4;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    const targets = {
      wingsOfLight: 0.0, // Clean crisp silhouette in idle!
      dragoonOrbit: 0.0,
      beamFire: 0.0,
      shieldAlpha: 0.0,
      saberAlpha: 0.0,
      overdriveAlpha: 0.0,
      radarAlpha: 0.0,
      sleepBlend: 0.0,
      leanAngle: 0.0,
      saluteBoost: 0.0,
    };

    if (this.mode === 'patrol') {
      targets.wingsOfLight = 0.72;
      targets.leanAngle = 0.14 * this.facing;
    } else if (this.mode === 'full_burst') {
      targets.wingsOfLight = 1.0;
      targets.beamFire = 1.0;
    } else if (this.mode === 'dragoon_orbit') {
      targets.wingsOfLight = 0.48;
      targets.dragoonOrbit = 1.0;
    } else if (this.mode === 'beam_shield') {
      targets.wingsOfLight = 0.25;
      targets.shieldAlpha = 1.0;
    } else if (this.mode === 'beam_saber') {
      targets.wingsOfLight = 0.62;
      targets.saberAlpha = 1.0;
    } else if (this.mode === 'overdrive') {
      targets.wingsOfLight = 1.0;
      targets.overdriveAlpha = 1.0;
    } else if (this.mode === 'radar_scan') {
      targets.radarAlpha = 1.0;
    } else if (this.mode === 'barrel_roll') {
      targets.wingsOfLight = 0.85;
    } else if (this.mode === 'salute') {
      targets.wingsOfLight = 0.75;
      targets.saluteBoost = 1.0;
    } else if (this.mode === 'sleep') {
      targets.sleepBlend = 1.0;
    }

    if (this.isDragging) {
      targets.wingsOfLight = Math.max(targets.wingsOfLight, 0.45);
    }

    const rate = 1 - Math.exp(-clampedDt * 7.5);
    for (const key of Object.keys(targets)) {
      this.rig[key] = lerp(this.rig[key], targets[key], rate);
    }
    this.dragTilt = lerp(this.dragTilt, this.targetDragTilt, rate);

    // Emit ambient particles
    if (this.mode === 'sleep') {
      if (Math.random() < clampedDt * 1.4) {
        this.spawnParticle({
          type: 'zzz',
          x: this.center.x + 26 * this.scale,
          y: this.center.y - 68 * this.scale,
          vx: 10 + Math.random() * 10,
          vy: -22 - Math.random() * 10,
          life: 0,
          maxLife: 2.0,
          size: 12 + Math.random() * 4,
        });
      }
    } else if (this.unitId === 'lacus' && (this.mode === 'full_burst' || this.mode === 'overdrive' || this.mode === 'salute' || this.mode === 'dragoon_orbit')) {
      const sparkRate = this.mode === 'full_burst' ? 6 : 3;
      if (Math.random() < clampedDt * sparkRate) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.spawnParticle({
          type: 'rose_bokeh',
          x: this.center.x + side * (55 + Math.random() * 68) * this.scale,
          y: this.center.y + (Math.random() - 0.3) * 110 * this.scale,
          vx: (Math.random() - 0.5) * 14,
          vy: -18 - Math.random() * 18,
          life: 0,
          maxLife: 1.5 + Math.random() * 0.6,
          size: 3.5 + Math.random() * 3.5,
        });
      }
    } else if (this.mode === 'overdrive') {
      if (Math.random() < clampedDt * 22) {
        const rx = (Math.random() - 0.5) * 145 * this.scale;
        this.spawnParticle({
          type: 'light_streak',
          x: this.center.x + rx,
          y: this.center.y + (72 + Math.random() * 24) * this.scale,
          vx: (Math.random() - 0.5) * 10,
          vy: -95 - Math.random() * 75,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          size: 1.4 + Math.random() * 1.4,
        });
      }
    } else if (!this.ecoMode && this.mode !== 'idle' && !this.unit.isHuman) {
      const sparkRate =
        this.mode === 'full_burst' || this.mode === 'barrel_roll'
          ? 14
          : this.mode === 'patrol'
            ? 10
            : 5;
      if (Math.random() < clampedDt * sparkRate) {
        const spread = (Math.random() - 0.5) * 64 * this.scale;
        this.spawnParticle({
          type: this.mode === 'full_burst' ? 'gold_streak' : 'light_streak',
          x: this.center.x + spread,
          y: this.center.y + (55 + Math.random() * 22) * this.scale,
          vx: (Math.random() - 0.5) * 24 - (this.mode === 'patrol' ? this.facing * 55 : 0),
          vy: 38 + Math.random() * 34,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.28,
          size: 1.3 + Math.random() * 1.2,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  drawSpriteFit(ctx, src, alpha, targetHeight) {
    const img = this.ensureSprite(src);
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const aspect = img.naturalWidth / img.naturalHeight;
    let drawH = targetHeight;
    let drawW = drawH * aspect;
    const maxW = 350;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = drawW / aspect;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = this.ecoMode ? 'medium' : 'high';
    ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const t = this.time;
    const hoverAmp =
      this.mode === 'sleep'
        ? 2.2
        : this.mode === 'overdrive'
          ? 4.6
          : this.unitId === 'lacus'
            ? 4.2
            : 5.2;
    const hoverFreq =
      this.mode === 'sleep'
        ? 1.4
        : this.mode === 'overdrive'
          ? 6.5
          : this.unitId === 'lacus'
            ? 1.85
            : 2.3;
    const hoverY = Math.sin(t * hoverFreq) * hoverAmp - this.rig.saluteBoost * 8;
    const shakeX = this.rig.overdriveAlpha > 0.3 ? Math.sin(t * 48) * 1.4 * this.rig.overdriveAlpha : 0;
    const recoilY = this.rig.beamFire > 0.5 ? Math.sin(t * 32) * 1.6 * this.rig.beamFire : 0;
    const breatheScale = 1 + Math.sin(t * 2.3) * 0.011;

    // Unit-authentic anime battle movement kinematics
    let unitMotionX = 0;
    let unitMotionY = 0;
    let unitMotionRot = 0;
    if (this.unitId === 'lacus') {
      // Gentle Fields of Hope / Quiet Night concert sway
      unitMotionRot = Math.sin(t * 1.85) * (this.mode === 'full_burst' ? 0.065 : 0.032);
      unitMotionX = Math.sin(t * 1.2) * (this.mode === 'full_burst' ? 6 : 2.5) * this.scale;
    } else if (this.unitId === 'infinite_justice' && this.mode === 'beam_saber') {
      // Athrun's acrobatic Griffon beam-blade kick lunge + aerial pitch
      unitMotionX = Math.sin(t * 7.8) * 16 * this.scale;
      unitMotionY = -Math.abs(Math.sin(t * 7.8)) * 9 * this.scale;
      unitMotionRot = Math.sin(t * 7.8) * 0.16;
    } else if (this.unitId === 'destiny' && this.mode === 'beam_saber') {
      // Shinn's heavy forward Arondight anti-ship sword cleave momentum
      const cleave = Math.sin(t * 5.2);
      unitMotionX = cleave * 14 * this.scale;
      unitMotionRot = cleave * 0.13;
    } else if (this.unitId === 'akatsuki' && this.mode === 'beam_saber') {
      // Type 73J2 twin-bladed Beam Naginata rhythmic combat spin sway
      unitMotionRot = Math.sin(t * 6.4) * 0.09;
      unitMotionY = Math.cos(t * 6.4) * 4 * this.scale;
    } else if (this.mode === 'beam_saber') {
      unitMotionX = Math.sin(t * 7.5) * 10 * this.scale;
      unitMotionRot = Math.sin(t * 7.5) * 0.08;
    } else if (this.unitId === 'strike_freedom' && this.mode === 'full_burst') {
      // HiMAT multi-lock vector hover precision snap
      unitMotionX = Math.sin(t * 3.8) * 4 * this.scale;
    }

    // 1. Subtle Hover Halo underneath feet
    this.drawHoverHalo(ctx, this.center.x, this.center.y + 102 * this.scale, t);

    // 2. Back-layer orbiting Super DRAGOON pods / Shiranui turrets / Pink Haros (z < 0)
    if (this.rig.dragoonOrbit > 0.05) {
      this.drawOrbitingDragoons(ctx, 'back');
    }

    // 3. Tactical Radar Scan backdrop ring
    if (this.rig.radarAlpha > 0.05) {
      this.drawRadarScan(ctx, t);
    }

    ctx.save();
    const dashOffsetX = this.mode === 'barrel_roll' ? Math.sin(this.rollAngle) * 34 * this.scale : 0;
    const dashOffsetY = this.mode === 'barrel_roll' ? Math.sin(this.rollAngle * 2) * 14 * this.scale : 0;
    const flipX = this.mode === 'patrol' ? this.facing : 1;

    // 3.5 Anime Speed-Mirage / Destiny Mirage Colloid Afterimages
    if (!this.ecoMode && this.afterimages.length > 0) {
      for (const ghost of this.afterimages) {
        ctx.save();
        ctx.translate(this.center.x + ghost.x * this.scale, this.center.y + hoverY + ghost.y * this.scale);
        ctx.scale(this.scale * breatheScale * flipX, this.scale * breatheScale);
        ctx.rotate(ghost.rot);
        ctx.filter =
          this.unitId === 'destiny'
            ? 'brightness(1.3) saturate(1.8) hue-rotate(-14deg)'
            : 'brightness(1.35) saturate(1.4)';
        this.drawSpriteFit(ctx, this.currentSpriteSrc, Math.max(0, ghost.alpha * 0.65), 216);
        ctx.restore();
      }
    }

    // 3.6 Anime Speedlines during High-Mobility Cruise (patrol)
    if (this.mode === 'patrol') {
      this.drawAnimeSpeedlines(ctx, t, flipX);
    }

    ctx.translate(
      this.center.x + shakeX + dashOffsetX + unitMotionX,
      this.center.y + hoverY + recoilY + dashOffsetY + unitMotionY
    );
    ctx.scale(this.scale * breatheScale * flipX, this.scale * breatheScale);
    ctx.rotate(
      this.rig.leanAngle * flipX +
        this.dragTilt * flipX +
        unitMotionRot +
        (this.mode === 'barrel_roll' ? Math.cos(this.rollAngle) * 0.14 : 0)
    );

    // 4. Polished Luminous Voiture Lumiere Wings of Light (additive blending, bounded inside canvas!)
    if (this.rig.wingsOfLight > 0.04) {
      this.drawPolishedWingsOfLight(ctx, t);
    }

    // 5. Overdrive Rising Energy Aura behind unit
    if (this.rig.overdriveAlpha > 0.05) {
      this.drawOverdriveAura(ctx, t);
    }

    // 5.5 Human Pilot Aura (Lacus Calming Harmony / Concert Ribbons, Kira Protective Ward) — strictly BEHIND sprite!
    if (this.unit.isHuman && (this.rig.shieldAlpha > 0.05 || this.rig.beamFire > 0.05)) {
      this.drawHumanAuraBehind(ctx, t);
    }

    // 6. Studio-Anime Gundam / Pilot Sprite (with smooth cross-fade)
    const targetH = this.unit.isHuman ? 226 : 220;
    if (this.spriteBlend < 1.0) {
      this.drawSpriteFit(ctx, this.prevSpriteSrc, 1.0 - this.spriteBlend, targetH);
    }
    this.drawSpriteFit(ctx, this.currentSpriteSrc, this.spriteBlend, targetH);

    // 7. Golden V-fin Star Glint (Mecha only — never put a mecha glint over a human pilot's face)
    if (!this.unit.isHuman) {
      const glintPhase = (t * 0.85) % 4.5;
      if (glintPhase < 0.45 || this.mode === 'salute' || this.mode === 'overdrive') {
        const gAlpha = this.mode === 'salute' || this.mode === 'overdrive' ? 0.95 : Math.sin((glintPhase / 0.45) * Math.PI);
        this.drawStarGlint(ctx, 10, -64, 11 * gAlpha, gAlpha);
      }
    }

    // 8. HiMAT Full Burst Multi-Beam Volley FX (Mecha weapon beams)
    if (!this.unit.isHuman && this.rig.beamFire > 0.15) {
      this.drawFullBurstBeams(ctx, t);
    }

    // 9. Mecha Beam Shields (Human pilots use clean behind-sprite aura above — NEVER block pilot body!)
    if (!this.unit.isHuman && this.rig.shieldAlpha > 0.05) {
      this.drawBeamShields(ctx, t);
    }

    // 10. Mecha Melee Slash FX
    if (!this.unit.isHuman && this.rig.saberAlpha > 0.05) {
      this.drawBeamSaberSlash(ctx, t);
    }

    ctx.restore();

    // 11. Front-layer orbiting Super DRAGOON pods (z >= 0)
    if (this.rig.dragoonOrbit > 0.05) {
      this.drawOrbitingDragoons(ctx, 'front');
    }

    // 12. Thruster sparks, overdrive motes & standby Zzz
    this.drawParticles(ctx);
  }

  drawHoverHalo(ctx, x, y, t) {
    ctx.save();
    const [wr, wg, wb] = this.unit.wingsColor;
    const pulse = 0.86 + Math.sin(t * 3.5) * 0.14;
    const rx = (50 + this.rig.wingsOfLight * 18) * this.scale * pulse;
    const ry = 10 * this.scale;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
    const alpha = this.mode === 'idle' ? 0.18 : 0.34;
    grad.addColorStop(0, `rgba(${wr}, ${wg}, ${wb}, ${alpha})`);
    grad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Unit-accurate back lighting:
   * - Strike Freedom (X20A): 4-per-side Voiture Lumiere plasma ribbons along its 8 DRAGOON wings
   * - Infinite Justice (X19A): 2 sleek Fatum-01 swept wing thruster plumes + subtle crimson/emerald core
   * - Akatsuki (ORB-01): Radiant golden Yata-no-Kagami mirror halo + soft Shiranui cone aura
   */
  drawPolishedWingsOfLight(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const power = this.rig.wingsOfLight * (0.82 + Math.sin(t * 9) * 0.12);
    const [wr, wg, wb] = this.unit.wingsColor;
    const [cr, cg, cb] = this.unit.wingsCore;

    if (this.unit.isHuman) {
      const haloR = 104 * (0.94 + Math.sin(t * 4.5) * 0.06);
      const grad = ctx.createRadialGradient(0, -10, 12, 0, -10, haloR);
      grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.38 * power})`);
      grad.addColorStop(0.5, `rgba(${wr}, ${wg}, ${wb}, ${0.24 * power})`);
      grad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -10, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (this.unitId === 'infinite_justice') {
      // Soft Fatum-01 backpack reactor glow
      const coreGrad = ctx.createRadialGradient(0, -48, 4, 0, -48, 70);
      coreGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.32 * power})`);
      coreGrad.addColorStop(0.5, `rgba(${wr}, ${wg}, ${wb}, ${0.2 * power})`);
      coreGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, -48, 70, 0, Math.PI * 2);
      ctx.fill();

      // Exactly 2 sleek swept plasma trails aligned with Infinite Justice's twin Fatum-01 wings
      for (const side of [-1, 1]) {
        const flutter = Math.sin(t * 7.5 + side) * 0.02;
        ctx.save();
        ctx.translate(side * 22, -56);
        ctx.rotate(side * (-0.42 + flutter));

        const len = 115 * (0.9 + power * 0.14);
        const wingGrad = ctx.createLinearGradient(0, 0, side * len, 0);
        wingGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.55 * power})`);
        wingGrad.addColorStop(0.35, `rgba(${wr}, ${wg}, ${wb}, ${0.42 * power})`);
        wingGrad.addColorStop(0.8, `rgba(52, 211, 153, ${0.14 * power})`);
        wingGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);

        ctx.fillStyle = wingGrad;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(side * len * 0.5, -15, side * len, -2);
        ctx.quadraticCurveTo(side * len * 0.5, 10, 0, 5);
        ctx.closePath();
        ctx.fill();

        // Crisp inner beam-edge filament
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.75 * power})`;
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 4, 0);
        ctx.lineTo(side * len * 0.78, -2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (this.unitId === 'destiny') {
      // Destiny Gundam (X42S): Iconic Scarlet-Rose & Iridescent Cyan Wings of Light!
      const coreGrad = ctx.createRadialGradient(0, -34, 8, 0, -34, 84);
      coreGrad.addColorStop(0, `rgba(255, 228, 230, ${0.42 * power})`);
      coreGrad.addColorStop(0.5, `rgba(244, 63, 94, ${0.26 * power})`);
      coreGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, -34, 84, 0, Math.PI * 2);
      ctx.fill();

      for (const side of [-1, 1]) {
        const flutter = Math.sin(t * 8 + side) * 0.03;
        ctx.save();
        ctx.translate(side * 18, -38);
        ctx.rotate(side * (-0.28 + flutter));
        const len = 148 * (0.9 + power * 0.14);
        const wGrad = ctx.createLinearGradient(0, 0, side * len, 0);
        wGrad.addColorStop(0, `rgba(255, 241, 242, ${0.65 * power})`);
        wGrad.addColorStop(0.32, `rgba(244, 63, 94, ${0.52 * power})`);
        wGrad.addColorStop(0.72, `rgba(56, 189, 248, ${0.22 * power})`);
        wGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(side * len * 0.5, -34, side * len, -6);
        ctx.quadraticCurveTo(side * len * 0.55, 22, 0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (this.unitId === 'akatsuki') {
      // Radiant golden Yata-no-Kagami mirror halo (smooth circular radiance, no spiky petals!)
      const haloR = 118 * (0.92 + Math.sin(t * 5) * 0.06);
      const haloGrad = ctx.createRadialGradient(0, -22, 16, 0, -22, haloR);
      haloGrad.addColorStop(0, `rgba(255, 251, 235, ${0.45 * power})`);
      haloGrad.addColorStop(0.38, `rgba(253, 224, 71, ${0.28 * power})`);
      haloGrad.addColorStop(0.72, `rgba(245, 158, 11, ${0.12 * power})`);
      haloGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(0, -22, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle concentric golden mirror shimmer ring
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.42 * power})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -22, 78 + Math.sin(t * 4) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Strike Freedom (X20A): 4-per-side Voiture Lumiere Wings of Light
    const coreGrad = ctx.createRadialGradient(0, -18, 6, 0, -18, 86);
    coreGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.36 * power})`);
    coreGrad.addColorStop(0.45, `rgba(${wr}, ${wg}, ${wb}, ${0.22 * power})`);
    coreGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, -18, 86, 0, Math.PI * 2);
    ctx.fill();

    const angles = [-0.56, -0.22, 0.12, 0.46];
    const lengths = [138, 152, 144, 120];

    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const flutter = Math.sin(t * 7 + i * 1.3) * 0.028;
        const len = lengths[i] * (0.88 + power * 0.16);

        ctx.save();
        ctx.translate(side * 14, -22 + i * 4);
        ctx.rotate(side * (angles[i] + flutter));

        const outerGrad = ctx.createLinearGradient(0, 0, side * len, 0);
        outerGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.52 * power})`);
        outerGrad.addColorStop(0.32, `rgba(${wr}, ${wg}, ${wb}, ${0.42 * power})`);
        outerGrad.addColorStop(0.75, `rgba(${wr}, ${wg}, ${wb}, ${0.14 * power})`);
        outerGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);

        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(side * len * 0.45, -18, side * len, -2);
        ctx.quadraticCurveTo(side * len * 0.45, 11, 0, 5);
        ctx.closePath();
        ctx.fill();

        const innerGrad = ctx.createLinearGradient(0, 0, side * len * 0.85, 0);
        innerGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.85 * power})`);
        innerGrad.addColorStop(0.55, `rgba(${wr}, ${wg}, ${wb}, ${0.38 * power})`);
        innerGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);

        ctx.strokeStyle = innerGrad;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 4, 0);
        ctx.quadraticCurveTo(side * len * 0.42, -5, side * len * 0.82, -1);
        ctx.stroke();

        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawAnimeSpeedlines(ctx, t, dir) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const [wr, wg, wb] = this.unit.wingsColor;
    for (let i = 0; i < 6; i += 1) {
      const progress = ((t * 2.8 + i * 0.19) % 1);
      const y = this.center.y + (-76 + i * 30) * this.scale;
      const startX = this.center.x + (dir > 0 ? 150 - progress * 300 : -150 + progress * 300);
      const len = 48 + (i % 3) * 24;
      const alpha = Math.sin(progress * Math.PI) * 0.45;
      const grad = ctx.createLinearGradient(startX, y, startX - dir * len, y);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.5, `rgba(${wr}, ${wg}, ${wb}, ${alpha * 0.8})`);
      grad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(startX - dir * len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Studio-anime behind-character aura for human pilots (Lacus Clyne & Kira Yamato).
   * Strictly rendered BEHIND the character sprite so faces, outfits, and expressions stay 100% crisp.
   */
  drawHumanAuraBehind(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const power = Math.max(this.rig.shieldAlpha, this.rig.beamFire);
    const [wr, wg, wb] = this.unit.wingsColor;

    if (this.unitId === 'lacus') {
      // Soft rose-gold concert spotlight & serene harmonic ring behind Lacus (Fields of Hope / SEED FREEDOM)
      const glowR = 112 * (0.95 + Math.sin(t * 2.6) * 0.05);
      const glow = ctx.createRadialGradient(0, -14, 16, 0, -14, glowR);
      glow.addColorStop(0, `rgba(255, 241, 242, ${0.38 * power})`);
      glow.addColorStop(0.45, `rgba(244, 114, 182, ${0.24 * power})`);
      glow.addColorStop(0.8, `rgba(254, 240, 138, ${0.12 * power})`);
      glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -14, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Delicate flowing rose-gold silk music ribbons behind her silhouette
      for (const offset of [-1, 1]) {
        const ribbonGrad = ctx.createLinearGradient(-125, 0, 125, 0);
        ribbonGrad.addColorStop(0, 'rgba(244, 114, 182, 0)');
        ribbonGrad.addColorStop(0.25, offset < 0 ? `rgba(244, 114, 182, ${0.55 * power})` : `rgba(254, 240, 138, ${0.52 * power})`);
        ribbonGrad.addColorStop(0.75, offset < 0 ? `rgba(254, 240, 138, ${0.48 * power})` : `rgba(244, 114, 182, ${0.52 * power})`);
        ribbonGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.strokeStyle = ribbonGrad;
        ctx.lineWidth = this.rig.beamFire > 0.2 ? 3.2 : 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -125; x <= 125; x += 12) {
          const y = offset * 26 - 10 + Math.sin(x * 0.042 + t * 3.4 + offset) * 16;
          if (x === -125) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Gentle expanding golden harmonic halo ring behind shoulders
      for (let k = 0; k < 2; k += 1) {
        const phase = (t * 0.9 + k * 0.5) % 1;
        const r = 42 + phase * 68;
        ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - phase) * 0.45 * power})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -16, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Kira Yamato: Sleek translucent indigo-cyan Compass tactical ward ring behind him
    const wardR = 96;
    const wGrad = ctx.createRadialGradient(0, -12, 20, 0, -12, wardR);
    wGrad.addColorStop(0, `rgba(224, 231, 255, ${0.26 * power})`);
    wGrad.addColorStop(0.55, `rgba(${wr}, ${wg}, ${wb}, ${0.2 * power})`);
    wGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.arc(0, -12, wardR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -12);
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.58 * power})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.restore();
  }

  drawOverdriveAura(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const a = this.rig.overdriveAlpha;
    const [wr, wg, wb] = this.unit.wingsColor;

    // Soft volumetric radial backlight behind the character (zero blocky bars!)
    const auraR = 114 * (0.94 + Math.sin(t * 5.2) * 0.06);
    const backGrad = ctx.createRadialGradient(0, -14, 14, 0, -14, auraR);
    backGrad.addColorStop(0, `rgba(255, 251, 235, ${0.42 * a})`);
    backGrad.addColorStop(0.38, `rgba(253, 224, 71, ${0.24 * a})`);
    backGrad.addColorStop(0.72, `rgba(${wr}, ${wg}, ${wb}, ${0.18 * a})`);
    backGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.arc(0, -14, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle Gundam SEED "SEED Crack" tapered radial light rays behind unit
    const crackPulse = 0.72 + Math.sin(t * 10) * 0.28;
    ctx.save();
    ctx.translate(0, -18);
    for (let i = 0; i < 10; i += 1) {
      const ang = (i * Math.PI) / 5 + t * 0.12;
      const innerR = 26;
      const outerR = 84 + (i % 2) * 28;
      const grad = ctx.createLinearGradient(
        Math.cos(ang) * innerR,
        Math.sin(ang) * innerR,
        Math.cos(ang) * outerR,
        Math.sin(ang) * outerR
      );
      grad.addColorStop(0, `rgba(255, 251, 235, ${0.65 * a * crackPulse})`);
      grad.addColorStop(0.45, `rgba(253, 224, 71, ${0.3 * a})`);
      grad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
      ctx.lineTo(Math.cos(ang) * outerR, Math.sin(ang) * outerR);
      ctx.stroke();
    }
    ctx.restore();

    // Delicate expanding Hyper-Deuterion shockwave ring
    const phase = (t * 1.15) % 1;
    const r = 34 + phase * 86;
    const ringAlpha = (1 - phase) * 0.48 * a;
    ctx.strokeStyle = `rgba(253, 224, 71, ${ringAlpha})`;
    ctx.lineWidth = 1.6 * (1 - phase) + 0.6;
    ctx.beginPath();
    ctx.arc(0, -12, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawBeamSaberSlash(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const a = this.rig.saberAlpha;
    const pulse = 0.8 + Math.sin(t * 14) * 0.2;

    const drawTaperedBeamBlade = (x0, y0, x1, y1, width, color) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      // Soft outer plasma glow
      const glowGrad = ctx.createLinearGradient(x0, y0, x1, y1);
      glowGrad.addColorStop(0, color);
      glowGrad.addColorStop(0.75, color);
      glowGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glowGrad;
      ctx.globalAlpha = 0.55 * a * pulse;
      ctx.beginPath();
      ctx.moveTo(x0 + nx * width * 1.35, y0 + ny * width * 1.35);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0 - nx * width * 1.35, y0 - ny * width * 1.35);
      ctx.closePath();
      ctx.fill();

      // White-hot tapered anime beam blade core
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.94 * a;
      ctx.beginPath();
      ctx.moveTo(x0 + nx * width * 0.42, y0 + ny * width * 0.42);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0 - nx * width * 0.42, y0 - ny * width * 0.42);
      ctx.closePath();
      ctx.fill();

      // Emitter flare at hilt base
      const flare = ctx.createRadialGradient(x0, y0, 1, x0, y0, width * 2.2);
      flare.addColorStop(0, `rgba(255, 255, 255, ${0.95 * a})`);
      flare.addColorStop(0.5, color);
      flare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flare;
      ctx.globalAlpha = 0.85 * a;
      ctx.beginPath();
      ctx.arc(x0, y0, width * 2.2, 0, Math.PI * 2);
      ctx.fill();
    };

    // 1. ZGMF-X42S Destiny Gundam: Sprite ALREADY holds the real painted Arondight sword + Palma Fiocina!
    // Trace a subtle luminous anime gleam right along the REAL sword edge & palm (zero fake scribbles).
    if (this.unitId === 'destiny') {
      drawTaperedBeamBlade(-32, -8, -138, -62, 4.2, '#38BDF8');
      const glintT = (t * 1.8) % 1;
      const gx = lerp(-38, -130, glintT);
      const gy = lerp(-11, -58, glintT);
      this.drawStarGlint(ctx, gx, gy, 11 * Math.sin(glintT * Math.PI) * a, a);
      // Subtle Palma Fiocina palm energy shimmer on Destiny's outstretched left hand
      const pf = ctx.createRadialGradient(44, -18, 1, 44, -18, 16 * pulse);
      pf.addColorStop(0, `rgba(255,255,255,${0.85 * a})`);
      pf.addColorStop(0.5, `rgba(56,189,248,${0.48 * a})`);
      pf.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = pf;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(44, -18, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 2. ZGMF-X19A Infinite Justice: Sprite ALREADY has real painted rose Super Lacerta saber & Griffon leg blade!
    // Enhance ONLY along the real painted beam edges with crisp luminous glints (no fake boomerang arcs!).
    if (this.unitId === 'infinite_justice') {
      drawTaperedBeamBlade(-44, -18, -116, 12, 3.8, '#FB7185');
      drawTaperedBeamBlade(-26, 30, -96, 58, 3.4, '#FB7185');
      const g1 = (t * 2.1) % 1;
      this.drawStarGlint(ctx, lerp(-48, -110, g1), lerp(-16, 10, g1), 10 * Math.sin(g1 * Math.PI) * a, a);
      ctx.restore();
      return;
    }

    // 3. ORB-01 Akatsuki: Crisp golden Yata-no-Kagami muzzle & blade edge flash (no fake circle covering torso!)
    if (this.unitId === 'akatsuki') {
      drawTaperedBeamBlade(-76, -24, -162, -38, 4.0, '#FDE047');
      this.drawStarGlint(ctx, -76, -24, 13 * pulse * a, a);
      ctx.restore();
      return;
    }

    // 4. ZGMF-X20A Strike Freedom: Two realistic held MA-M02G Super Lacerta beam sabers emerging from
    // Strike Freedom's ACTUAL raised left & right fists in beam_shield.png — NEVER a fake X across the chest!
    const sway = Math.sin(t * 5.2) * 10;
    // Left-hand saber angled cleanly outward-left from viewer-left gold fist
    drawTaperedBeamBlade(-25, -26, -125, -74 + sway, 4.4, '#22D3EE');
    // Right-hand saber angled cleanly outward-right from viewer-right gold fist
    drawTaperedBeamBlade(38, -26, 138, -74 - sway, 4.4, '#22D3EE');
    ctx.restore();
  }

  drawRadarScan(ctx, t) {
    ctx.save();
    const a = this.rig.radarAlpha;
    const cx = this.center.x;
    const cy = this.center.y - 4 * this.scale;
    const r = 104 * this.scale;

    ctx.translate(cx, cy);

    // Outer dashed tactical reticle
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.48 * a})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([8, 6]);
    ctx.save();
    ctx.rotate(t * 0.8);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating ring
    ctx.setLineDash([4, 8]);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 * a})`;
    ctx.save();
    ctx.rotate(-t * 1.2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    // Rotating sonar sweep sector
    const sweep = (t * 2.4) % (Math.PI * 2);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.14 * a})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, sweep, sweep + 0.65);
    ctx.closePath();
    ctx.fill();

    // Target lock-on corners
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.72 * a})`;
    ctx.lineWidth = 2;
    const b = r * 0.86;
    const len = 12;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * b, sy * (b - len));
      ctx.lineTo(sx * b, sy * b);
      ctx.lineTo(sx * (b - len), sy * b);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFullBurstBeams(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const power = this.rig.beamFire * (0.82 + Math.sin(t * 36) * 0.18);

    const drawBeam = (x0, y0, x1, y1, width, outerColor) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = outerColor;
      ctx.globalAlpha = 0.62 * power;
      ctx.lineWidth = width * 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#FFFBEB';
      ctx.globalAlpha = 0.96 * power;
      ctx.lineWidth = width * 0.72;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      const g = ctx.createRadialGradient(x0, y0, 1, x0, y0, width * 2.4);
      g.addColorStop(0, `rgba(255, 251, 235, ${0.95 * power})`);
      g.addColorStop(0.5, outerColor);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x0, y0, width * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    if (this.unit.isHuman) {
      const [wr, wg, wb] = this.unit.wingsColor;
      // Lacus Clyne: Fields of Hope flowing pink-gold concert ribbons + harmonic rings
      if (this.unitId === 'lacus') {
        for (const offset of [-1, 1]) {
          ctx.strokeStyle = offset < 0 ? `rgba(244, 114, 182, ${0.65 * power})` : `rgba(254, 240, 138, ${0.6 * power})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let x = -130; x <= 130; x += 14) {
            const y = offset * 28 + Math.sin(x * 0.045 + t * 4.5 + offset) * 18;
            if (x === -130) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      for (let k = 0; k < 2; k += 1) {
        const phase = (t * 1.6 + k * 0.5) % 1;
        const r = 24 + phase * 92;
        ctx.strokeStyle = `rgba(${wr}, ${wg}, ${wb}, ${(1 - phase) * 0.72 * power})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -12, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (this.unitId === 'infinite_justice') {
      // Infinite Justice (X19A): Twin Fatum-01 Hyper Fortis cannons aligned to real backpack barrels
      drawBeam(-20, -78, -142, -108, 3.6, '#FB7185');
      drawBeam(28, -78, 152, -108, 3.6, '#FB7185');
      ctx.restore();
      return;
    }

    if (this.unitId === 'destiny') {
      // Destiny Gundam (X42S): Align with destiny_combat.png (Palma Fiocina glowing left palm + M2000GX shoulder beam!)
      drawBeam(22, -88, 182, -112, 4.6, '#38BDF8');
      const pfGrad = ctx.createRadialGradient(44, -18, 2, 44, -18, 20);
      pfGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * power})`);
      pfGrad.addColorStop(0.45, `rgba(56, 189, 248, ${0.85 * power})`);
      pfGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = pfGrad;
      ctx.beginPath();
      ctx.arc(44, -18, 20, 0, Math.PI * 2);
      ctx.fill();
      drawBeam(44, -18, 204, -4, 5.0, '#38BDF8');
      ctx.restore();
      return;
    }

    if (this.unitId === 'akatsuki') {
      // Akatsuki (ORB-01): Right-hand Hyakurai rifle muzzle + Shiranui turret tips aligned cleanly
      drawBeam(-98, -28, -220, -40, 4.8, '#FDE047');
      drawBeam(-82, -86, -206, -110, 3.4, '#FB923C');
      drawBeam(72, -86, 200, -110, 3.4, '#FB923C');
      ctx.restore();
      return;
    }

    // Strike Freedom (X20A): HiMAT Full Burst strictly aligned to real rifle, railgun, and Callidus muzzles (no fake boxes/unattached lines!)
    drawBeam(-102, -24, -220, -38, 4.8, this.unit.beamPrimary);
    drawBeam(102, -24, 220, -38, 4.8, this.unit.beamPrimary);
    drawBeam(-66, 12, -206, 38, 3.6, this.unit.beamSecondary);
    drawBeam(66, 12, 206, 38, 3.6, this.unit.beamSecondary);

    const cg = ctx.createRadialGradient(0, -14, 2, 0, -14, 22);
    cg.addColorStop(0, `rgba(255, 251, 235, ${0.95 * power})`);
    cg.addColorStop(0.45, `rgba(253, 224, 71, ${0.72 * power})`);
    cg.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -14, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBeamShields(ctx, t) {
    const a = this.rig.shieldAlpha;
    const pulse = 0.9 + Math.sin(t * 9) * 0.1;
    const [sr, sg, sb] = this.unit.shieldColor;

    // ORB-01 Akatsuki: Clean Yata-no-Kagami mirror deflection anchored right on Akatsuki's ACTUAL shield (+68, -16)
    if (this.unitId === 'akatsuki') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hitX = 68;
      const hitY = -16;

      // Subtle golden mirror sheen right over the actual shield surface (never covers torso/head!)
      const sheen = ctx.createRadialGradient(hitX, hitY, 2, hitX, hitY, 34 * pulse);
      sheen.addColorStop(0, `rgba(255, 251, 235, ${0.78 * a})`);
      sheen.addColorStop(0.5, `rgba(253, 224, 71, ${0.38 * a})`);
      sheen.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(hitX, hitY, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Incoming enemy beam hitting the golden shield & cleanly reflecting out as a golden counter-beam
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(244, 114, 182, ${0.76 * a})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(205, -68);
      ctx.lineTo(hitX, hitY);
      ctx.stroke();

      ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * a})`;
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(hitX, hitY);
      ctx.lineTo(198, 48);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * a})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      this.drawStarGlint(ctx, hitX, hitY, 15 * a * pulse, a);
      ctx.restore();
      return;
    }

    const positions =
      this.unitId === 'infinite_justice'
        ? [{ x: 56, y: -14, rot: 0.14 }]
        : this.unitId === 'destiny'
          ? [{ x: 54, y: -16, rot: 0.15 }]
          : [
              { x: -58, y: -24, rot: -0.22 },
              { x: 64, y: -24, rot: 0.22 },
            ];

    for (const pos of positions) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rot);

      const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
      grad.addColorStop(0, `rgba(240, 253, 255, ${0.52 * a})`);
      grad.addColorStop(0.55, `rgba(${sr}, ${sg}, ${sb}, ${0.3 * a})`);
      grad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, ${0.04 * a})`);

      ctx.fillStyle = grad;
      ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${0.82 * a * pulse})`;
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const ang = (i * Math.PI) / 3;
        const rx = Math.cos(ang) * 20 * pulse;
        const ry = Math.sin(ang) * 33 * pulse;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawOrbitingDragoons(ctx, layer) {
    const t = this.time;
    const isHaro = this.unitId === 'lacus';
    // Canonical counts: Strike Freedom 8 Super DRAGOONs, Akatsuki 7 Shiranui turrets, Lacus 3 real studio Pink Haros
    const count = this.unitId === 'strike_freedom' ? 8 : this.unitId === 'akatsuki' ? 7 : 3;
    const radiusX = (isHaro ? 106 : 122) * this.scale * this.rig.dragoonOrbit;
    const radiusY = (isHaro ? 30 : 40) * this.scale * this.rig.dragoonOrbit;
    const [wr, wg, wb] = this.unit.wingsColor;

    for (let i = 0; i < count; i += 1) {
      const a = t * (isHaro ? 1.1 : 1.85) + (i * Math.PI * 2) / count;
      const z = Math.sin(a);
      if (layer === 'back' && z >= 0) continue;
      if (layer === 'front' && z < 0) continue;

      const tiltY = this.unitId === 'strike_freedom' ? (i % 2 === 0 ? -12 : 12) * Math.cos(a) : 0;
      const bounceY = isHaro ? Math.sin(t * 3.8 + i * 2.1) * -7 : Math.sin(t * 3.5 + i) * 4;
      const getPos = (ang) => ({
        x: this.center.x + Math.cos(ang) * radiusX,
        y: this.center.y + (isHaro ? -18 : -8) * this.scale + Math.sin(ang) * radiusY + tiltY * this.scale + bounceY * this.scale,
      });

      const pos = getPos(a);
      const prev1 = getPos(a - 0.16);
      const prev2 = getPos(a - 0.34);
      const podScale = (0.76 + (z + 1) * 0.14) * this.scale;

      if (isHaro) {
        // Real studio-anime Pink Haro sprite (haro_pink.png) — zero fake circles or military contrails!
        if (!this.podSprites.haro) {
          this.podSprites.haro = this.loadImage('assets/sprites/haro_pink.png');
        }
        const haroImg = this.podSprites.haro;
        if (haroImg && haroImg.complete && haroImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(Math.sin(t * 3.2 + i) * 0.14);
          const sz = 36 * podScale;
          ctx.globalAlpha = 0.96 * this.rig.dragoonOrbit;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(haroImg, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }
        continue;
      }

      // Smooth curved Gundam SEED plasma contrail ribbon behind each DRAGOON pod
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const trailGrad = ctx.createLinearGradient(pos.x, pos.y, prev2.x, prev2.y);
      trailGrad.addColorStop(0, `rgba(255, 255, 255, ${0.7 * this.rig.dragoonOrbit})`);
      trailGrad.addColorStop(0.35, `rgba(${wr}, ${wg}, ${wb}, ${0.48 * this.rig.dragoonOrbit})`);
      trailGrad.addColorStop(1, `rgba(${wr}, ${wg}, ${wb}, 0)`);
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 3.6 * podScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.quadraticCurveTo(prev1.x, prev1.y, prev2.x, prev2.y);
      ctx.stroke();
      ctx.restore();

      const velAngle = Math.atan2(pos.y - prev1.y, pos.x - prev1.x);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(podScale, podScale);
      ctx.rotate(velAngle);

      const podKey = this.unitId === 'akatsuki' ? 'akatsuki' : 'sf';
      if (!this.podSprites[podKey]) {
        this.podSprites[podKey] = this.loadImage(
          podKey === 'akatsuki' ? 'assets/sprites/dragoon_akatsuki.png' : 'assets/sprites/dragoon_sf.png'
        );
      }
      const spriteImg = this.podSprites[podKey];
      if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(spriteImg, -26, -11, 52, 22);
      }
      ctx.restore();
    }
  }

  drawStarGlint(ctx, x, y, radius, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(255, 251, 235, ${alpha})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? radius : radius * 0.22;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx) {
    ctx.save();
    const [wr, wg, wb] = this.unit.wingsColor;
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.type === 'zzz') {
        ctx.font = `700 ${Math.round(p.size)}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = `rgba(125, 211, 252, ${alpha * 0.85})`;
        ctx.fillText('Z', p.x, p.y);
      } else if (p.type === 'rose_bokeh') {
        // Soft feathered rose-gold bokeh glow mote (zero crude font symbols or flat circles!)
        ctx.globalCompositeOperation = 'lighter';
        const r = p.size * (0.7 + 0.5 * Math.sin(alpha * Math.PI));
        const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r * 1.8);
        g.addColorStop(0, `rgba(255, 245, 248, ${alpha * 0.85})`);
        g.addColorStop(0.45, `rgba(244, 114, 182, ${alpha * 0.45})`);
        g.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp tapered anime energy light streak aligned to velocity (zero flat HTML5 dots!)
        ctx.globalCompositeOperation = 'lighter';
        const isGold = p.type === 'gold_streak';
        const tailX = p.x - p.vx * 0.08;
        const tailY = p.y - p.vy * 0.08;
        const grad = ctx.createLinearGradient(p.x, p.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.9})`);
        grad.addColorStop(
          0.4,
          isGold ? `rgba(253, 224, 71, ${alpha * 0.72})` : `rgba(${wr}, ${wg}, ${wb}, ${alpha * 0.72})`
        );
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

window.StrikeFreedomRenderer = StrikeFreedomRenderer;
window.STRIKE_FREEDOM_MODES = ANIMATION_MODES;
window.GUNDAM_ROSTER = UNIT_ROSTER;
