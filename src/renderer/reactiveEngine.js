/**
 * Per-Gundam Reactive Animation Engine
 * Maps live CPU %, RAM %, Battery, and Idle duration to unit-authentic animations
 * so Strike Freedom (X20A), Infinite Justice (X19A), and Akatsuki (ORB-01)
 * each react with their own distinct combat & standby personality.
 */

const REACTIVE_PROFILES = {
  strike_freedom: {
    name: 'Strike Freedom',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 85 && ram >= 82) {
        return {
          mode: 'overdrive',
          reason: `System overload (CPU ${Math.round(cpu)}% / RAM ${Math.round(ram)}%)`,
          quip: `SEED Mode awakened! CPU ${Math.round(cpu)}% & RAM ${Math.round(ram)}%!`,
        };
      }
      if (cpu >= 75) {
        return {
          mode: 'full_burst',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `CPU at ${Math.round(cpu)}%! Engaging HiMAT Full Burst Mode!`,
        };
      }
      if (ram >= 80 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Power reserves low! Raising MX2200 Beam Shields.'
            : `RAM pressure (${Math.round(ram)}%)! MX2200 Beam Shields online.`,
        };
      }
      if (cpu >= 42) {
        return {
          mode: 'dragoon_orbit',
          reason: `Moderate CPU (${Math.round(cpu)}%)`,
          quip: `Workload rising (${Math.round(cpu)}% CPU). Deploying Super DRAGOON pods.`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'All sectors quiet. Entering low-power standby...',
        };
      }
      if (cpu < 22 && idleSec >= 18 && Math.floor(idleSec / 18) % 3 === 1) {
        return {
          mode: 'radar_scan',
          reason: 'Idle perimeter scan',
          quip: 'Running routine perimeter scan. Systems nominal.',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },

  infinite_justice: {
    name: 'Infinite Justice',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 85 && ram >= 82) {
        return {
          mode: 'full_burst',
          reason: `System overload (CPU ${Math.round(cpu)}% / RAM ${Math.round(ram)}%)`,
          quip: `Full barrage! Fatum-01 & MA-M1911 locked at ${Math.round(cpu)}% CPU!`,
        };
      }
      if (cpu >= 74) {
        return {
          mode: 'beam_saber',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `CPU surge (${Math.round(cpu)}%)! Igniting Twin Super Lacerta Beam Sabers!`,
        };
      }
      if (ram >= 84 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Low power alert! MX2002 Beam Carry Shield deployed.'
            : `RAM at ${Math.round(ram)}%! Holding the line with MX2002 Shield!`,
        };
      }
      if (ram >= 72) {
        return {
          mode: 'barrel_roll',
          reason: `Elevated RAM (${Math.round(ram)}%)`,
          quip: `Memory spike (${Math.round(ram)}%)! Executing high-G evasive roll!`,
        };
      }
      if (cpu >= 40) {
        return {
          mode: 'patrol',
          reason: `Moderate CPU (${Math.round(cpu)}%)`,
          quip: `Fatum-01 thrusters active — cruising at ${Math.round(cpu)}% CPU.`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'Fatum-01 docked. Standing by in low-power mode...',
        };
      }
      if (cpu < 22 && idleSec >= 20 && Math.floor(idleSec / 20) % 3 === 1) {
        return {
          mode: 'salute',
          reason: 'Idle readiness check',
          quip: 'Athrun Zala, Infinite Justice standing ready.',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },

  destiny: {
    name: 'Destiny Gundam',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 85 && ram >= 82) {
        return {
          mode: 'full_burst',
          reason: `System overload (CPU ${Math.round(cpu)}% / RAM ${Math.round(ram)}%)`,
          quip: `Long-Range Beam Cannon & Palma Fiocina at ${Math.round(cpu)}% CPU!`,
        };
      }
      if (cpu >= 74) {
        return {
          mode: 'beam_saber',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `CPU spike (${Math.round(cpu)}%)! Drawing Arondight Anti-Ship Sword!`,
        };
      }
      if (ram >= 84 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Low power! Deploying Solidus Fulgor Beam Shield.'
            : `RAM at ${Math.round(ram)}%! Solidus Fulgor Shield online!`,
        };
      }
      if (ram >= 72) {
        return {
          mode: 'barrel_roll',
          reason: `Elevated RAM (${Math.round(ram)}%)`,
          quip: `Mirage Colloid afterimages active (${Math.round(ram)}% RAM)!`,
        };
      }
      if (cpu >= 40) {
        return {
          mode: 'patrol',
          reason: `Moderate CPU (${Math.round(cpu)}%)`,
          quip: `Deploying scarlet Wings of Light (${Math.round(cpu)}% CPU)!`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'Wings of Light powered down. Entering standby...',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },

  akatsuki: {
    name: 'Akatsuki',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 88) {
        return {
          mode: 'overdrive',
          reason: `Peak CPU (${Math.round(cpu)}%)`,
          quip: `Peak load (${Math.round(cpu)}%)! Yata-no-Kagami Golden Overdrive!`,
        };
      }
      if (cpu >= 74 && ram >= 75) {
        return {
          mode: 'full_burst',
          reason: `Heavy load (CPU ${Math.round(cpu)}% / RAM ${Math.round(ram)}%)`,
          quip: `Shiranui DRAGOON & Hyakurai rifle volley engaged!`,
        };
      }
      if (cpu >= 72) {
        return {
          mode: 'dragoon_orbit',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `CPU at ${Math.round(cpu)}%! Deploying golden Shiranui DRAGOON turrets!`,
        };
      }
      if (ram >= 78 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Battery low! Activating golden Yata-no-Kagami mirror barrier.'
            : `RAM at ${Math.round(ram)}%! Reflecting load with Yata-no-Kagami barrier!`,
        };
      }
      if (cpu >= 38) {
        return {
          mode: 'radar_scan',
          reason: `Moderate CPU (${Math.round(cpu)}%)`,
          quip: `Shiranui tactical radar tracking ${Math.round(cpu)}% CPU activity.`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'Mirror armor resting. Entering quiet standby...',
        };
      }
      if (cpu < 22 && idleSec >= 18 && Math.floor(idleSec / 18) % 3 === 1) {
        return {
          mode: 'radar_scan',
          reason: 'Idle tactical sweep',
          quip: 'Akatsuki recon sweep complete. All clear.',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },

  kira: {
    name: 'Kira Yamato',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 78) {
        return {
          mode: 'overdrive',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `SEED focus active! Handling ${Math.round(cpu)}% CPU load together!`,
        };
      }
      if (ram >= 80 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Battery is running low — might want to plug in soon!'
            : `Memory is at ${Math.round(ram)}% — I'll keep watch!`,
        };
      }
      if (cpu >= 40) {
        return {
          mode: 'radar_scan',
          reason: `Active CPU (${Math.round(cpu)}%)`,
          quip: `Monitoring system telemetry (${Math.round(cpu)}% CPU).`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'Everything is calm. Taking a quick breather...',
        };
      }
      if (cpu < 22 && idleSec >= 20 && Math.floor(idleSec / 20) % 3 === 1) {
        return {
          mode: 'salute',
          reason: 'Friendly check-in',
          quip: 'All clear! Let me know if you need Strike Freedom.',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },

  lacus: {
    name: 'Lacus Clyne',
    resolve(cpu, ram, idleSec, lowBattery) {
      if (cpu >= 75) {
        return {
          mode: 'full_burst',
          reason: `High CPU (${Math.round(cpu)}%)`,
          quip: `Singing a song of courage for ${Math.round(cpu)}% CPU! ♪`,
        };
      }
      if (ram >= 80 || lowBattery) {
        return {
          mode: 'beam_shield',
          reason: lowBattery ? 'Low battery' : `High RAM (${Math.round(ram)}%)`,
          quip: lowBattery
            ? 'Haro says battery is getting sleepy! Please recharge.'
            : `RAM is busy (${Math.round(ram)}%) — sending calming harmony. ♫`,
        };
      }
      if (cpu >= 38) {
        return {
          mode: 'dragoon_orbit',
          reason: `Active CPU (${Math.round(cpu)}%)`,
          quip: `Pink Haros are orbiting to cheer you on! (${Math.round(cpu)}% CPU)`,
        };
      }
      if (cpu < 10 && ram < 65 && idleSec >= 45) {
        return {
          mode: 'sleep',
          reason: 'Extended low load',
          quip: 'Peaceful silence... Haro and I will rest gently.',
        };
      }
      if (cpu < 22 && idleSec >= 18 && Math.floor(idleSec / 18) % 3 === 1) {
        return {
          mode: 'salute',
          reason: 'Melody cheer',
          quip: 'You are doing wonderfully today! ♪',
        };
      }
      return { mode: 'idle', reason: 'Nominal', quip: null };
    },
  },
};

function resolveUnitReaction(unitId, telemetry, idleSec = 0) {
  const profile = REACTIVE_PROFILES[unitId] || REACTIVE_PROFILES.strike_freedom;
  const cpu = Number(telemetry?.cpuPercent || 0);
  const ram = Number(telemetry?.memPercent || 0);
  const lowBattery = Boolean(
    telemetry?.hasBattery &&
      !telemetry?.batteryCharging &&
      typeof telemetry?.batteryPercent === 'number' &&
      telemetry.batteryPercent <= 18
  );

  // Orca-Agent local sub-agent awareness (preserves all standard CPU/RAM/Idle behavior when absent)
  const orcaSummary = telemetry?.orca?.summary;
  if (orcaSummary) {
    if (orcaSummary.escalatedCount > 0 && cpu < 85) {
      return {
        mode: 'beam_shield',
        reason: `Orca escalation (${orcaSummary.escalatedCount})`,
        quip: `Orca alert: ${orcaSummary.escalatedCount} task escalated to Architect!`,
      };
    }
    if (orcaSummary.workingCount > 0 && cpu < 42 && ram < 78 && !lowBattery) {
      const workingAgent = (telemetry.orca.agents || []).find((a) => a.status === 'working');
      const modelLabel = workingAgent?.model ? ` on ${workingAgent.model}` : '';
      const mode = unitId === 'lacus' ? 'dragoon_orbit' : unitId === 'infinite_justice' ? 'patrol' : 'radar_scan';
      return {
        mode,
        reason: `Orca active (${orcaSummary.workingCount} agent${orcaSummary.workingCount > 1 ? 's' : ''})`,
        quip: workingAgent
          ? `${workingAgent.name}${modelLabel} working locally — Yielding resources!`
          : `${orcaSummary.workingCount} local Orca agent(s) active!`,
      };
    }
  }

  return profile.resolve(cpu, ram, idleSec, lowBattery);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { resolveUnitReaction, REACTIVE_PROFILES };
}
if (typeof window !== 'undefined') {
  window.resolveUnitReaction = resolveUnitReaction;
  window.GUNDAM_REACTIVE_PROFILES = REACTIVE_PROFILES;
}
