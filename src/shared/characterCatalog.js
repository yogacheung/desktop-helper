/**
 * Shared Character & Per-Unit Animation Catalog (Main + Renderer)
 * Ensures System Tray menus, HUD animation buttons, pill quick-actions,
 * and pilot comms always match the currently active Gundam or Human Pilot.
 */

const CHARACTER_CATALOG = {
  strike_freedom: {
    id: 'strike_freedom',
    title: 'ZGMF-X20A Strike Freedom',
    quickMode: 'full_burst',
    quickTitle: 'HiMAT Full Burst Mode',
    animations: [
      { mode: 'idle', hudLabel: 'Hover', trayLabel: 'Hover Ready (Idle)', quip: 'Hover thrusters stabilized. Standing by.' },
      { mode: 'patrol', hudLabel: 'Cruise', trayLabel: 'High-Mobility Cruise', quip: 'High-Mobility Cruise engaged.' },
      { mode: 'full_burst', hudLabel: 'Full Burst ⚡', trayLabel: 'HiMAT Full Burst Mode', gold: true, quip: 'HiMAT Full Burst Mode! All Super DRAGOONs locked!' },
      { mode: 'dragoon_orbit', hudLabel: 'DRAGOON', trayLabel: 'Super DRAGOON Orbit', quip: 'Deploying Super DRAGOON pods for perimeter scan.' },
      { mode: 'beam_shield', hudLabel: 'MX2200 Shield', trayLabel: 'MX2200 Beam Shield', quip: 'MX2200 Beam Shields online.' },
      { mode: 'beam_saber', hudLabel: 'Beam Saber', trayLabel: 'Twin Beam Saber Slash', quip: 'Super Lacerta Beam Sabers ignited!' },
      { mode: 'overdrive', hudLabel: 'SEED Mode', trayLabel: 'SEED Mode Overdrive', gold: true, quip: 'SEED Mode awakened! Hyper-Deuterion overdrive!' },
      { mode: 'radar_scan', hudLabel: 'Radar Scan', trayLabel: 'Tactical Radar Scan', quip: 'Long-range Multi-Lock radar scan initiated.' },
      { mode: 'barrel_roll', hudLabel: 'Speed Mirage', trayLabel: 'Speed Mirage Evade', quip: 'Executing high-G Speed Mirage evasive dash!' },
      { mode: 'salute', hudLabel: 'Salute', trayLabel: 'Salute', quip: 'ZGMF-X20A Strike Freedom, ready for sortie!' },
      { mode: 'sleep', hudLabel: 'Standby', trayLabel: 'Standby / Sleep', quip: 'Entering low-power standby mode...' },
    ],
  },

  infinite_justice: {
    id: 'infinite_justice',
    title: 'ZGMF-X19A Infinite Justice',
    quickMode: 'beam_saber',
    quickTitle: 'Twin Super Lacerta Beam Sabers',
    animations: [
      { mode: 'idle', hudLabel: 'Hover', trayLabel: 'Hover Ready (Idle)', quip: 'Fatum-01 thrusters stabilized. Standing by.' },
      { mode: 'patrol', hudLabel: 'Fatum Cruise', trayLabel: 'Fatum-01 High-Speed Cruise', quip: 'Fatum-01 flight pack engaged!' },
      { mode: 'full_burst', hudLabel: 'Barrage ⚡', trayLabel: 'Fatum-01 Full Barrage', gold: true, quip: 'MA-M1911 Rifle & Fatum-01 cannons firing!' },
      { mode: 'beam_saber', hudLabel: 'Lacerta Saber', trayLabel: 'Super Lacerta Saber Slash', gold: true, quip: 'Twin Super Lacerta Beam Sabers ignited!' },
      { mode: 'beam_shield', hudLabel: 'MX2002 Shield', trayLabel: 'MX2002 Beam Carry Shield', quip: 'MX2002 Beam Carry Shield deployed.' },
      { mode: 'overdrive', hudLabel: 'SEED Mode', trayLabel: 'SEED Mode Overdrive', gold: true, quip: 'Athrun Zala — SEED Mode awakened!' },
      { mode: 'radar_scan', hudLabel: 'Recon Scan', trayLabel: 'Tactical Recon Scan', quip: 'Scanning sector telemetry.' },
      { mode: 'barrel_roll', hudLabel: 'Evasive Dash', trayLabel: 'High-G Evasive Dash', quip: 'Executing high-G evasive maneuver!' },
      { mode: 'salute', hudLabel: 'Salute', trayLabel: 'Salute', quip: 'ZGMF-X19A Infinite Justice, ready for orders!' },
      { mode: 'sleep', hudLabel: 'Standby', trayLabel: 'Standby / Sleep', quip: 'Fatum-01 docked. Entering standby...' },
    ],
  },

  destiny: {
    id: 'destiny',
    title: 'ZGMF-X42S Destiny Gundam',
    quickMode: 'full_burst',
    quickTitle: 'Wings of Light + Long-Range Cannon',
    animations: [
      { mode: 'idle', hudLabel: 'Hover', trayLabel: 'Hover Ready (Idle)', quip: 'ZGMF-X42S Destiny Gundam standing by.' },
      { mode: 'patrol', hudLabel: 'Wings of Light', trayLabel: 'Wings of Light Cruise', gold: true, quip: 'Deploying scarlet Wings of Light!' },
      { mode: 'full_burst', hudLabel: 'Beam Cannon ⚡', trayLabel: 'Long-Range Cannon & Palma', gold: true, quip: 'M2000GX Long-Range Beam Cannon & Palma Fiocina firing!' },
      { mode: 'beam_saber', hudLabel: 'Arondight', trayLabel: 'Arondight Anti-Ship Sword', gold: true, quip: 'Drawing MMI-714 Arondight Anti-Ship Sword!' },
      { mode: 'beam_shield', hudLabel: 'Solidus Shield', trayLabel: 'MX2351 Solidus Fulgor Shield', quip: 'Solidus Fulgor beam shield deployed!' },
      { mode: 'overdrive', hudLabel: 'SEED Mode', trayLabel: 'SEED Mode Overdrive', gold: true, quip: 'Shinn Asuka — Hyper-Deuterion Overdrive!' },
      { mode: 'radar_scan', hudLabel: 'Recon Scan', trayLabel: 'Tactical Recon Scan', quip: 'Scanning combat sector.' },
      { mode: 'barrel_roll', hudLabel: 'Mirage Dash', trayLabel: 'Mirage Colloid Afterimage', quip: 'Engaging Mirage Colloid afterimage dash!' },
      { mode: 'salute', hudLabel: 'Salute', trayLabel: 'Salute', quip: 'Destiny Gundam, ready to sortie!' },
      { mode: 'sleep', hudLabel: 'Standby', trayLabel: 'Standby / Sleep', quip: 'Wings folded. Entering standby...' },
    ],
  },

  akatsuki: {
    id: 'akatsuki',
    title: 'ORB-01 Akatsuki (Shiranui)',
    quickMode: 'full_burst',
    quickTitle: 'Shiranui DRAGOON Volley',
    animations: [
      { mode: 'idle', hudLabel: 'Hover', trayLabel: 'Hover Ready (Idle)', quip: 'Yata-no-Kagami armor nominal. Standing by.' },
      { mode: 'patrol', hudLabel: 'Cruise', trayLabel: 'Shiranui High-Mobility', quip: 'Shiranui space pack cruising.' },
      { mode: 'full_burst', hudLabel: 'Volley ⚡', trayLabel: 'Shiranui DRAGOON Volley', gold: true, quip: 'Hyakurai rifle & Shiranui turrets firing!' },
      { mode: 'dragoon_orbit', hudLabel: 'Gold DRAGOON', trayLabel: 'Golden DRAGOON Orbit', gold: true, quip: 'Deploying golden Shiranui DRAGOON turrets!' },
      { mode: 'beam_shield', hudLabel: 'Mirror Shield', trayLabel: 'Yata-no-Kagami Barrier', quip: 'Yata-no-Kagami beam reflection barrier active!' },
      { mode: 'beam_saber', hudLabel: 'Naginata', trayLabel: 'Twin Beam Naginata Slash', quip: 'Twin-bladed beam naginata engaged!' },
      { mode: 'overdrive', hudLabel: 'Gold Overdrive', trayLabel: 'Golden Mirror Overdrive', gold: true, quip: 'Making the impossible possible — Golden Overdrive!' },
      { mode: 'radar_scan', hudLabel: 'Recon', trayLabel: 'Shiranui Tactical Radar', quip: 'Shiranui long-range recon scan active.' },
      { mode: 'barrel_roll', hudLabel: 'Mirror Dash', trayLabel: 'Mirror Mirage Dash', quip: 'Executing high-speed evasive dash!' },
      { mode: 'salute', hudLabel: 'Salute', trayLabel: 'Salute', quip: 'ORB-01 Akatsuki, standing ready!' },
      { mode: 'sleep', hudLabel: 'Standby', trayLabel: 'Standby / Sleep', quip: 'Mirror armor resting in low-power standby...' },
    ],
  },

  kira: {
    id: 'kira',
    title: 'Kira Yamato (Commander)',
    quickMode: 'overdrive',
    quickTitle: 'SEED Focus Aura',
    animations: [
      { mode: 'idle', hudLabel: 'Stand By', trayLabel: 'Standing By (Idle)', quip: 'Kira Yamato here — all systems peaceful.' },
      { mode: 'overdrive', hudLabel: 'SEED Focus ⚡', trayLabel: 'SEED Focus Aura', gold: true, quip: 'SEED focus active! Let us handle this together!' },
      { mode: 'radar_scan', hudLabel: 'Telemetry', trayLabel: 'Tactical Telemetry Scan', quip: 'Checking system CPU and RAM telemetry.' },
      { mode: 'beam_shield', hudLabel: 'Ward Aura', trayLabel: 'Protective Ward Aura', quip: 'Keeping watch over your workspace!' },
      { mode: 'barrel_roll', hudLabel: 'Speed Dash', trayLabel: 'Quick Dash', quip: 'Moving into position!' },
      { mode: 'salute', hudLabel: 'Greet', trayLabel: 'Wave & Greet', quip: 'Good to see you! Stay hydrated and focused.' },
      { mode: 'sleep', hudLabel: 'Rest', trayLabel: 'Take a Breather (Sleep)', quip: 'Everything is quiet. Taking a short breather...' },
    ],
  },

  lacus: {
    id: 'lacus',
    title: 'Lacus Clyne & Pink Haro',
    quickMode: 'full_burst',
    quickTitle: 'Song of Courage ♪',
    animations: [
      { mode: 'idle', hudLabel: 'Graceful', trayLabel: 'Graceful Idle', quip: 'Lacus Clyne & Haro are here with you. ♪' },
      { mode: 'full_burst', hudLabel: 'Song ♪ ⚡', trayLabel: 'Song of Courage ♪', gold: true, quip: 'Singing a gentle melody of courage for you! ♪♫' },
      { mode: 'dragoon_orbit', hudLabel: 'Pink Haros', trayLabel: 'Pink Haro Orbit', quip: 'Pink Haros are orbiting to cheer you on!' },
      { mode: 'beam_shield', hudLabel: 'Harmony', trayLabel: 'Calming Harmony Aura', quip: 'Sending a peaceful, calming aura. ♫' },
      { mode: 'barrel_roll', hudLabel: 'Twirl', trayLabel: 'Gentle Twirl', quip: 'Spinning gracefully with Haro!' },
      { mode: 'salute', hudLabel: 'Cheer', trayLabel: 'Cheer & Wave', quip: 'You are doing wonderfully today! ♪' },
      { mode: 'sleep', hudLabel: 'Rest', trayLabel: 'Peaceful Rest (Sleep)', quip: 'Haro and I will rest quietly until you need us...' },
    ],
  },
};

function getCharacterCatalog(unitId) {
  return CHARACTER_CATALOG[unitId] || CHARACTER_CATALOG.strike_freedom;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CHARACTER_CATALOG, getCharacterCatalog };
}
if (typeof window !== 'undefined') {
  window.CHARACTER_CATALOG = CHARACTER_CATALOG;
  window.getCharacterCatalog = getCharacterCatalog;
}
