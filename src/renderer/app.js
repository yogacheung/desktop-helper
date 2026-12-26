(() => {
  const api = window.strikeFreedomAPI || null;

  const canvas = document.getElementById('gundam-canvas');
  const gundam = new window.StrikeFreedomRenderer(canvas);
  const sfx = typeof window.GundamSFX === 'function' ? new window.GundamSFX() : null;

  const speechBubble = document.getElementById('speech-bubble');
  const speechText = document.getElementById('speech-text');
  const hudDrawer = document.getElementById('hud-drawer');
  const pillDot = document.getElementById('pill-status-dot');

  const STORAGE_KEY_TASKS = 'sf_tactical_tasks_v1';
  const STORAGE_KEY_PREFS = 'sf_prefs_v1';
  const BUILTIN_UNITS = ['strike_freedom', 'infinite_justice', 'destiny', 'akatsuki', 'kira', 'lacus'];
  let unitOrder = [...BUILTIN_UNITS];

  const state = {
    hudOpen: false,
    activeTab: 'sys',
    taskView: 'notes', // auto-switches to 'orca' when Orca tasks exist unless user chose manually
    userPickedTaskView: false,
    taskStageFilter: 'all',
    powerMode: 'auto', // 'auto' (AI Yield) | 'eco' | 'standard'
    ecoActive: false,
    autoReact: true,
    sfxEnabled: false,
    patrolMove: false,
    patrolDir: 1,
    ghostLocked: false,
    unitId: 'strike_freedom',
    manualMode: 'idle',
    autoOverrideMode: null,
    cpuHistory: [],
    ramHistory: [],
    speechTimeout: null,
    lastAlertAt: 0,
    lastActivityAt: Date.now(),
    manualOverrideUntil: 0,
    lastTelemetry: null,
    lastOrcaSignature: '',
    lastTaskSignature: '',
    ignoreMouse: true,
  };

  // Load persisted preferences
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PREFS) || '{}');
    if (typeof saved.autoReact === 'boolean') state.autoReact = saved.autoReact;
    if (typeof saved.sfxEnabled === 'boolean') {
      state.sfxEnabled = saved.sfxEnabled;
      if (sfx) sfx.setEnabled(saved.sfxEnabled);
    }
    if (typeof saved.scale === 'number') gundam.setScale(saved.scale);
    if (typeof saved.unitId === 'string' && window.GUNDAM_ROSTER[saved.unitId]) {
      state.unitId = saved.unitId;
      gundam.setUnit(saved.unitId);
    }
    if (['auto', 'eco', 'standard'].includes(saved.powerMode)) {
      state.powerMode = saved.powerMode;
    }
  } catch {
    // ignore storage errors
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({
          autoReact: state.autoReact,
          sfxEnabled: state.sfxEnabled,
          scale: gundam.scale,
          unitId: state.unitId,
          powerMode: state.powerMode,
        })
      );
    } catch {
      // ignore
    }
  }

  function applyEcoVisualState(ecoActive) {
    const next = Boolean(ecoActive);
    if (state.ecoActive === next) return;
    state.ecoActive = next;
    document.body.classList.toggle('eco-mode', next);
    gundam.setEcoMode(next);
    const ecoPill = document.getElementById('pill-eco-badge');
    if (ecoPill) ecoPill.classList.toggle('hidden', !next);
  }

  function syncPowerButtons(mode) {
    state.powerMode = mode;
    document.querySelectorAll('.power-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.power === mode);
    });
    if (mode === 'eco') applyEcoVisualState(true);
    else if (mode === 'standard') applyEcoVisualState(false);
  }

  function syncHudStateToMain() {
    if (api && typeof api.setHudState === 'function') {
      api.setHudState(state.hudOpen, state.activeTab);
    }
  }

  function playModeSfx(mode) {
    if (!sfx || !state.sfxEnabled) return;
    if (state.unitId === 'lacus' && (mode === 'full_burst' || mode === 'salute' || mode === 'dragoon_orbit')) {
      sfx.play('haro');
    } else if (mode === 'full_burst') {
      sfx.play('beam');
    } else if (mode === 'beam_saber') {
      sfx.play('saber');
    } else if (mode === 'beam_shield') {
      sfx.play('shield');
    } else if (mode === 'overdrive') {
      sfx.play('overdrive');
    }
  }

  function renderAnimGridForUnit() {
    const grid = document.getElementById('anim-grid');
    if (!grid || typeof window.getCharacterCatalog !== 'function') return;
    const catalog = window.getCharacterCatalog(state.unitId);
    grid.innerHTML = '';
    for (const anim of catalog.animations) {
      const btn = document.createElement('button');
      btn.className = `anim-btn${anim.gold ? ' gold' : ''}${gundam.mode === anim.mode ? ' active' : ''}`;
      btn.dataset.mode = anim.mode;
      btn.textContent = anim.hudLabel;
      btn.addEventListener('click', () => setAnimationMode(anim.mode, true, true));
      grid.appendChild(btn);
    }
    const quickBtn = document.getElementById('btn-quick-burst');
    if (quickBtn) {
      quickBtn.title = catalog.quickTitle || 'Special Action';
    }
  }

  function syncUnitUI() {
    const unit = window.GUNDAM_ROSTER[state.unitId];
    const pillBtn = document.getElementById('btn-cycle-unit');
    if (pillBtn && unit) {
      pillBtn.textContent = unit.code;
      pillBtn.style.color = unit.accent;
    }
    document.querySelectorAll('.unit-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.unit === state.unitId);
    });
    renderAnimGridForUnit();
    if (api && typeof api.notifyUnitChanged === 'function') {
      api.notifyUnitChanged(state.unitId);
    }
  }

  function setUnit(unitId, announce = true) {
    if (!window.GUNDAM_ROSTER[unitId]) return;
    state.unitId = unitId;
    state.autoOverrideMode = null;
    state.manualOverrideUntil = 0;
    gundam.setUnit(unitId);

    if (typeof window.getCharacterCatalog === 'function') {
      const catalog = window.getCharacterCatalog(unitId);
      const supported = catalog.animations.some((a) => a.mode === gundam.mode);
      if (!supported) {
        gundam.setMode('idle');
        state.manualMode = 'idle';
      }
    }

    syncUnitUI();
    savePrefs();
    if (state.lastTelemetry) {
      handleTelemetry(state.lastTelemetry);
    }
    if (announce) {
      const u = window.GUNDAM_ROSTER[unitId];
      say(`${u.fullName} — ${u.pilot}, ready!`, 3200);
    }
  }

  function say(message, durationMs = 3400) {
    speechText.textContent = message;
    speechBubble.classList.remove('hidden');
    if (state.speechTimeout) clearTimeout(state.speechTimeout);
    state.speechTimeout = setTimeout(() => {
      speechBubble.classList.add('hidden');
    }, durationMs);
  }

  function setIgnoreMouse(ignore) {
    if (!api || state.ghostLocked) return;
    if (state.ignoreMouse === ignore) return;
    state.ignoreMouse = ignore;
    api.setIgnoreMouseEvents(ignore, { forward: true });
  }

  function syncAnimButtons(activeMode) {
    document.querySelectorAll('.anim-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === activeMode);
    });
  }

  function setAnimationMode(mode, announce = false, isManual = true) {
    state.manualMode = mode;
    if (isManual) {
      state.autoOverrideMode = null;
      state.manualOverrideUntil = Date.now() + 12000;
      state.lastActivityAt = Date.now();
    }
    gundam.setMode(mode);
    syncAnimButtons(mode);
    playModeSfx(mode);
    if (announce) {
      const catalog = typeof window.getCharacterCatalog === 'function' ? window.getCharacterCatalog(state.unitId) : null;
      const matched = catalog?.animations.find((a) => a.mode === mode);
      say(matched?.quip || `Mode: ${mode}`);
    }
  }

  function refreshVisibleHudFromCache() {
    if (!state.hudOpen || !state.lastTelemetry) return;
    state.lastOrcaSignature = '';
    state.lastTaskSignature = '';
    handleTelemetry(state.lastTelemetry);
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.hud-tab').forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.hud-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tab}`);
    });
    syncHudStateToMain();
    refreshVisibleHudFromCache();
  }

  function toggleHud(force, targetTab = null) {
    state.hudOpen = typeof force === 'boolean' ? force : !state.hudOpen;
    hudDrawer.classList.toggle('hidden', !state.hudOpen);
    if (state.hudOpen && targetTab) {
      switchTab(targetTab);
    } else {
      syncHudStateToMain();
      refreshVisibleHudFromCache();
    }
  }

  // --- Click-through & Dragging Logic ---
  let dragging = false;
  let dragMoved = false;
  let dragStartScreenX = 0;
  let dragStartScreenY = 0;
  let winStartX = 0;
  let winStartY = 0;
  let lastDragX = 0;

  window.addEventListener('mousemove', (e) => {
    if (!state.ecoActive) {
      gundam.setPointerLook(e.clientX, e.clientY);
    }

    if (dragging) {
      const dx = e.screenX - dragStartScreenX;
      const dy = e.screenY - dragStartScreenY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
      const vx = e.screenX - lastDragX;
      lastDragX = e.screenX;
      gundam.setDragging(true, vx);
      if (api) {
        api.moveWindow(winStartX + dx, winStartY + dy);
      }
      return;
    }

    const overInteractive = Boolean(e.target && e.target.closest('.interactive-zone'));
    if (overInteractive) {
      setIgnoreMouse(false);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const hitGundam = gundam.hitTest(e.clientX - rect.left, e.clientY - rect.top);
    setIgnoreMouse(!hitGundam);
  });

  canvas.addEventListener('mousedown', async (e) => {
    if (e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    if (!gundam.hitTest(e.clientX - rect.left, e.clientY - rect.top)) return;

    dragging = true;
    dragMoved = false;
    dragStartScreenX = e.screenX;
    dragStartScreenY = e.screenY;
    lastDragX = e.screenX;
    canvas.classList.add('dragging');
    setIgnoreMouse(false);

    if (api) {
      const bounds = await api.getWindowBounds();
      if (bounds) {
        winStartX = bounds.x;
        winStartY = bounds.y;
      }
    }
  });

  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('dragging');
    gundam.setDragging(false, 0);

    if (!dragMoved) {
      if (gundam.mode === 'sleep') {
        setAnimationMode('idle', true);
      } else {
        gundam.triggerSalute();
        const quips = window.GUNDAM_ROSTER[state.unitId]?.quips || ['All systems green!'];
        say(quips[Math.floor(Math.random() * quips.length)], 2800);
      }
    } else {
      say('Sector repositioned. Thrusters stabilized.', 2200);
    }
  });

  canvas.addEventListener('dblclick', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (gundam.hitTest(e.clientX - rect.left, e.clientY - rect.top)) {
      toggleHud();
    }
  });

  // --- Pill & HUD Navigation ---
  document.getElementById('btn-toggle-hud').addEventListener('click', () => toggleHud());
  document.getElementById('btn-close-hud').addEventListener('click', () => toggleHud(false));
  document.getElementById('btn-pill-orca')?.addEventListener('click', () => {
    if (state.hudOpen && state.activeTab === 'orca') {
      toggleHud(false);
    } else {
      toggleHud(true, 'orca');
    }
  });
  document.getElementById('btn-cycle-unit').addEventListener('click', () => {
    const idx = (unitOrder.indexOf(state.unitId) + 1) % unitOrder.length;
    setUnit(unitOrder[idx], true);
  });
  document.querySelectorAll('.unit-card').forEach((card) => {
    card.addEventListener('click', () => setUnit(card.dataset.unit, true));
  });

  document.getElementById('btn-orca-workspace')?.addEventListener('click', async () => {
    if (!api || typeof api.selectOrcaWorkspace !== 'function') return;
    const res = await api.selectOrcaWorkspace();
    if (res && res.ok && res.workspacePath) {
      const name = res.workspacePath.split(/[\\/]/).pop();
      say(`Linked Orca workspace: ${name}`, 3000);
    }
  });

  document.getElementById('btn-orca-refresh')?.addEventListener('click', () => {
    if (api && typeof api.refreshOrcaNow === 'function') {
      api.refreshOrcaNow();
    }
  });

  async function loadAndRenderCustomUnits(announce = false) {
    if (!api || typeof api.getCustomUnits !== 'function') return;
    const customList = await api.getCustomUnits();
    const grid = document.getElementById('unit-grid');
    if (!grid) return;

    grid.querySelectorAll('.unit-card.custom-unit').forEach((el) => el.remove());
    unitOrder = [...BUILTIN_UNITS];

    for (const u of customList || []) {
      gundam.registerUnit(u);
      unitOrder.push(u.id);
      const btn = document.createElement('button');
      btn.className = `unit-card custom-unit${state.unitId === u.id ? ' active' : ''}`;
      btn.dataset.unit = u.id;

      const img = document.createElement('img');
      img.src = u.sprites.idle;
      img.alt = u.name;

      const code = document.createElement('span');
      code.className = 'unit-code';
      code.textContent = u.code;

      const title = document.createElement('strong');
      title.textContent = u.name;

      const sub = document.createElement('small');
      sub.textContent = 'Custom';

      btn.append(img, code, title, sub);
      btn.addEventListener('click', () => setUnit(u.id, true));
      grid.appendChild(btn);
    }

    if (announce) {
      const count = (customList || []).length;
      say(count > 0 ? `Loaded ${count} custom unit(s)!` : 'Drop PNG/WebP sprites into custom-units folder.', 3000);
    }
  }

  document.getElementById('btn-open-custom-dir')?.addEventListener('click', () => {
    if (api && typeof api.openCustomUnitsFolder === 'function') {
      api.openCustomUnitsFolder();
      say('Drop transparent PNG/WebP files here, then click Reload!', 3600);
    }
  });
  document.getElementById('btn-reload-custom')?.addEventListener('click', () => {
    loadAndRenderCustomUnits(true);
  });

  loadAndRenderCustomUnits(false);
  syncUnitUI();

  document.getElementById('btn-quick-burst').addEventListener('click', () => {
    const catalog = typeof window.getCharacterCatalog === 'function' ? window.getCharacterCatalog(state.unitId) : null;
    const quickMode = catalog?.quickMode || 'full_burst';
    if (gundam.mode === quickMode) {
      setAnimationMode('idle', true);
    } else {
      setAnimationMode(quickMode, true);
    }
  });

  document.querySelectorAll('.hud-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => switchTab(tabBtn.dataset.tab));
  });

  function applyTaskView(view) {
    state.taskView = view;
    document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.taskView === view));
    document.getElementById('orca-tasks-view')?.classList.toggle('active', view === 'orca');
    document.getElementById('local-tasks-view')?.classList.toggle('active', view === 'notes');
  }

  // Tasks sub-view switcher (Orca Queue vs Quick Notes)
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.userPickedTaskView = true;
      applyTaskView(btn.dataset.taskView);
    });
  });
  applyTaskView(state.taskView);

  // Orca stage filter chips
  document.querySelectorAll('.stage-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.taskStageFilter = chip.dataset.stage || 'all';
      document.querySelectorAll('.stage-chip').forEach((c) => c.classList.toggle('active', c === chip));
      state.lastTaskSignature = '';
      if (state.lastTelemetry?.orca) {
        renderOrcaTasks(state.lastTelemetry.orca);
      }
    });
  });

  // Power / AI Yield Mode buttons
  document.querySelectorAll('.power-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mode = btn.dataset.power || 'auto';
      syncPowerButtons(mode);
      savePrefs();
      if (api && typeof api.setPowerMode === 'function') {
        await api.setPowerMode(mode);
      }
      const labels = {
        auto: 'AI Yield active: auto-reduces Helper CPU/RAM when local AI runs.',
        eco: 'Ultra-Low Eco locked: minimal CPU & RAM footprint.',
        standard: 'Standard mode: higher FPS & glass blur enabled.',
      };
      say(labels[mode] || 'Power mode updated.', 3000);
    });
  });

  if (api && typeof api.getPowerMode === 'function') {
    api.getPowerMode().then((m) => {
      if (m) syncPowerButtons(m);
    });
  } else {
    syncPowerButtons(state.powerMode);
  }

  const chkAutoReact = document.getElementById('chk-auto-react');
  chkAutoReact.checked = state.autoReact;
  chkAutoReact.addEventListener('change', () => {
    state.autoReact = chkAutoReact.checked;
    savePrefs();
    say(state.autoReact ? 'Auto-telemetry reactions enabled.' : 'Auto-telemetry reactions paused.');
  });

  const chkPatrolMove = document.getElementById('chk-patrol-move');
  chkPatrolMove.addEventListener('change', () => {
    state.patrolMove = chkPatrolMove.checked;
    if (state.patrolMove) {
      setAnimationMode('patrol', true);
    } else if (gundam.mode === 'patrol') {
      setAnimationMode('idle', false);
    }
  });

  const chkAutoLaunch = document.getElementById('chk-auto-launch');
  if (api && typeof api.getAutoLaunch === 'function') {
    api.getAutoLaunch().then((enabled) => {
      chkAutoLaunch.checked = Boolean(enabled);
    });
  }
  chkAutoLaunch.addEventListener('change', async () => {
    if (!api || typeof api.setAutoLaunch !== 'function') return;
    const active = await api.setAutoLaunch(chkAutoLaunch.checked);
    chkAutoLaunch.checked = Boolean(active);
    say(active ? 'Start on login enabled.' : 'Start on login disabled.', 2600);
  });

  const chkSfx = document.getElementById('chk-sfx');
  if (chkSfx) {
    chkSfx.checked = state.sfxEnabled;
    chkSfx.addEventListener('change', () => {
      state.sfxEnabled = chkSfx.checked;
      if (sfx) {
        sfx.setEnabled(state.sfxEnabled);
        if (state.sfxEnabled) sfx.play('haro');
      }
      savePrefs();
      say(state.sfxEnabled ? 'Synthesized SFX enabled.' : 'Sound effects muted.', 2200);
    });
  }

  document.querySelectorAll('.scale-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = parseFloat(btn.dataset.scale);
      gundam.setScale(s);
      document.querySelectorAll('.scale-btn').forEach((b) => b.classList.toggle('active', b === btn));
      savePrefs();
    });
  });

  // --- Formatting Helpers ---
  function formatRate(bytesPerSec) {
    if (!bytesPerSec || bytesPerSec < 1024) return `${Math.round(bytesPerSec || 0)} B/s`;
    if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
  }

  function formatRam(ramMb) {
    if (!ramMb || ramMb <= 0) return '0 MB';
    if (ramMb >= 1024) return `${(ramMb / 1024).toFixed(1)} GB`;
    return `${Math.round(ramMb)} MB`;
  }

  function formatUptime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
    return `${h}h ${m}m`;
  }

  function renderSparkline(polylineEl, values) {
    if (!values.length || !polylineEl) return;
    const maxPts = 30;
    const w = 360;
    const h = 30;
    const step = w / Math.max(1, maxPts - 1);
    const pts = values
      .map((v, idx) => {
        const x = (idx * step).toFixed(1);
        const y = (h - (Math.max(0, Math.min(100, v)) / 100) * (h - 4) + 2).toFixed(1);
        return `${x},${y}`;
      })
      .join(' ');
    polylineEl.setAttribute('points', pts);
  }

  // --- Orca Sub-Agents Rendering (Requirements 1 & 2) ---
  function renderOrcaAgents(orca) {
    if (!orca) return;
    const sum = orca.summary || {};

    // Floating Pill AI chip — shows ALL running AI sessions (Antigravity, Claude, Codex, Ollama, Orca, etc.)
    // Hidden in normal CPU/RAM mode when zero AI sessions/models/escalations are active
    const pillBtn = document.getElementById('btn-pill-orca');
    const pillCount = document.getElementById('pill-orca-count');
    const runningSessions = sum.runningSessionsCount || 0;
    const hasPillActivity = Boolean(
      (sum.workingCount || 0) > 0 || runningSessions > 0 || (sum.loadedModelsCount || 0) > 0 || (sum.escalatedCount || 0) > 0
    );
    if (pillBtn && pillCount) {
      pillBtn.classList.remove('working', 'loaded', 'escalated');
      pillBtn.classList.toggle('hidden', !hasPillActivity);
      if (sum.escalatedCount > 0) {
        pillBtn.classList.add('escalated');
        pillCount.textContent = `!${sum.escalatedCount}`;
        pillBtn.title = `AI Monitor: ${sum.escalatedCount} escalated task(s) • ${runningSessions} session(s) running`;
      } else if (sum.workingCount > 0) {
        pillBtn.classList.add('working');
        pillCount.textContent =
          sum.aiRamGb >= 1 ? `${sum.workingCount}/${runningSessions}·${sum.aiRamGb.toFixed(0)}G` : `${sum.workingCount}/${runningSessions}`;
        pillBtn.title = `AI Monitor: ${sum.workingCount} working / ${runningSessions} running • ${sum.aiCpuPercent}% CPU • ${sum.aiRamGb} GB RAM`;
      } else if (runningSessions > 0) {
        pillBtn.classList.add('loaded');
        pillCount.textContent = sum.aiRamGb >= 1 ? `${runningSessions}·${sum.aiRamGb.toFixed(0)}G` : String(runningSessions);
        pillBtn.title = `AI Monitor: ${runningSessions} running AI session(s) • ${sum.aiCpuPercent}% CPU • ${sum.aiRamGb} GB RAM`;
      } else {
        pillCount.textContent = '0';
      }
    }

    // Skip DOM rebuild of ORCA panel if HUD is closed or on another tab
    if (!state.hudOpen || state.activeTab !== 'orca') return;

    const badge = document.getElementById('orca-working-badge');
    const usage = document.getElementById('orca-ai-usage');
    const wsBtn = document.getElementById('btn-orca-workspace');
    const budgetText = document.getElementById('orca-mem-budget-text');
    const budgetBar = document.getElementById('bar-orca-ram');

    if (badge) {
      badge.className = 'orca-badge';
      if (sum.workingCount > 0) {
        badge.classList.add('working');
        badge.textContent = `${sum.workingCount} WORKING · ${runningSessions} AI`;
      } else if (runningSessions > 0) {
        badge.classList.add('loaded');
        badge.textContent = `${runningSessions} RUNNING`;
      } else if (orca.connected) {
        badge.textContent = 'STANDBY';
      } else {
        badge.textContent = 'NORMAL';
      }
    }

    if (usage) {
      usage.textContent = `AI ${(sum.aiCpuPercent || 0).toFixed(0)}% CPU · ${(sum.aiRamGb || 0).toFixed(1)} GB`;
    }

    if (wsBtn) {
      wsBtn.textContent = orca.workspaceName ? `📁 ${orca.workspaceName}` : '📁 Select Orca';
      wsBtn.title = orca.workspacePath || 'Select Orca-Agent workspace folder';
    }

    document.getElementById('dot-ollama')?.classList.toggle('on', Boolean(orca.ollamaOnline));
    document.getElementById('dot-litellm')?.classList.toggle('on', Boolean(orca.litellmOnline));
    document.getElementById('dot-mcp')?.classList.toggle('on', Boolean(orca.mcpOnline));

    const safePeak = sum.safePeakGb || 27.5;
    const ramPct = Math.min(100, Math.round(((sum.aiRamGb || 0) / safePeak) * 100));
    if (budgetText) {
      budgetText.textContent = `${(sum.aiRamGb || 0).toFixed(1)} / ${safePeak} GB safe`;
    }
    if (budgetBar) {
      budgetBar.style.width = `${ramPct}%`;
      budgetBar.classList.toggle('warn', ramPct >= 85);
    }

    // Avoid redundant DOM churn if agent snapshot hasn't changed
    const agents = Array.isArray(orca.agents) ? orca.agents : [];
    const sig = JSON.stringify(
      agents.map((a) => [a.id, a.source, a.status, a.model, a.cpuPercent, a.ramMb, a.currentTaskId, a.activeTools])
    );
    if (sig === state.lastOrcaSignature) return;
    state.lastOrcaSignature = sig;

    const listEl = document.getElementById('orca-agent-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (agents.length === 0) {
      const hint = document.createElement('div');
      hint.className = 'empty-hint';
      hint.textContent =
        'Normal CPU & RAM monitor mode — no local AI agents running or connected. Start Ollama/Orca or link a workspace to monitor sub-agents.';
      listEl.appendChild(hint);
      return;
    }

    for (const ag of agents) {
      const card = document.createElement('div');
      card.className = `agent-card ${ag.status || 'idle'}`;

      // Row 1: Agent Name, Task Pill, CPU & RAM
      const head = document.createElement('div');
      head.className = 'agent-head';

      const nameWrap = document.createElement('div');
      nameWrap.className = 'agent-name-wrap';

      const dot = document.createElement('span');
      dot.className = `agent-dot ${ag.status || 'idle'}`;

      const name = document.createElement('span');
      name.className = 'agent-name';
      name.textContent = ag.name;

      nameWrap.append(dot, name);
      if (ag.source && ag.source !== 'local') {
        const srcLabels = {
          antigravity: 'AGY',
          orca: 'ORCA',
          claude: 'CLAUDE',
          codex: 'CODEX',
          gemini: 'GEMINI',
          ollama: 'OLLAMA',
          mlx: 'MLX',
          'ai-gen': 'AI-GEN',
          mcp: 'MCP',
        };
        const srcPill = document.createElement('span');
        srcPill.className = 'agent-source-pill';
        srcPill.textContent = srcLabels[ag.source] || ag.source.toUpperCase().slice(0, 6);
        nameWrap.appendChild(srcPill);
      }
      if (ag.currentTaskId) {
        const taskPill = document.createElement('span');
        taskPill.className = 'agent-task-pill';
        taskPill.textContent = ag.currentTaskId;
        taskPill.title = ag.currentTaskId;
        nameWrap.appendChild(taskPill);
      }

      const metrics = document.createElement('span');
      metrics.className = 'agent-metrics';
      const cpuStrong = document.createElement('strong');
      cpuStrong.textContent = `${(ag.cpuPercent || 0).toFixed(1)}%`;
      metrics.append(cpuStrong, document.createTextNode(` · ${formatRam(ag.ramMb || 0)}`));

      head.append(nameWrap, metrics);

      // Row 2: Model + Route
      const modelRow = document.createElement('div');
      modelRow.className = 'agent-model-row';

      const modelPill = document.createElement('span');
      modelPill.className = 'model-pill';
      modelPill.textContent = ag.model || 'unassigned';
      modelPill.title = `Model: ${ag.model || 'none'}`;

      const routeTag = document.createElement('span');
      routeTag.className = 'route-tag';
      routeTag.textContent = ag.route || ag.role;

      modelRow.append(modelPill, routeTag);

      // Row 3: Active tools (highlighted) + configured allowed tools
      const toolsRow = document.createElement('div');
      toolsRow.className = 'agent-tools-row';

      const activeSet = new Set(ag.activeTools || []);
      for (const tool of ag.activeTools || []) {
        const chip = document.createElement('span');
        chip.className = 'tool-chip active';
        chip.textContent = `▶ ${tool}`;
        toolsRow.appendChild(chip);
      }
      for (const tool of ag.allowedTools || []) {
        if (activeSet.has(tool)) continue;
        const chip = document.createElement('span');
        chip.className = 'tool-chip';
        chip.textContent = tool;
        toolsRow.appendChild(chip);
      }

      card.append(head, modelRow, toolsRow);
      listEl.appendChild(card);
    }
  }

  // --- Orca Tasks & Progress Rendering (Requirement 3) ---
  function renderOrcaTasks(orca) {
    if (!orca || !orca.tasks) return;
    const t = orca.tasks;
    const totalChip = document.getElementById('orca-task-total-chip');
    if (totalChip) totalChip.textContent = String(t.total || 0);

    // If user hasn't explicitly toggled, show Orca Queue when Orca tasks exist and Quick Notes otherwise
    if (!state.userPickedTaskView) {
      const preferred = (t.total || 0) > 0 ? 'orca' : 'notes';
      if (state.taskView !== preferred) applyTaskView(preferred);
    }

    if (!state.hudOpen || state.activeTab !== 'tasks') return;

    const summaryEl = document.getElementById('orca-progress-summary');
    const barEl = document.getElementById('bar-orca-progress');
    if (summaryEl) {
      summaryEl.textContent = `${t.overallProgressPercent || 0}% (${t.done || 0}/${t.total || 0} done)`;
    }
    if (barEl) {
      barEl.style.width = `${Math.min(100, t.overallProgressPercent || 0)}%`;
    }

    const counts = t.counts || {};
    const setCnt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val || 0);
    };
    setCnt('cnt-all', t.total);
    setCnt('cnt-wip', counts['in-progress']);
    setCnt('cnt-rev', counts.reviews);
    setCnt('cnt-esc', counts.escalations);
    setCnt('cnt-bl', counts.backlog);
    setCnt('cnt-done', counts.done);

    const filtered = (t.items || []).filter(
      (item) => state.taskStageFilter === 'all' || item.stage === state.taskStageFilter
    );

    const sig = JSON.stringify([
      state.taskStageFilter,
      filtered.map((x) => [x.id, x.stage, x.progressPercent, x.hasWorktree, x.attempts]),
    ]);
    if (sig === state.lastTaskSignature) return;
    state.lastTaskSignature = sig;

    const listEl = document.getElementById('orca-task-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (filtered.length === 0) {
      const hint = document.createElement('div');
      hint.className = 'empty-hint';
      hint.textContent =
        t.total === 0
          ? 'No Orca ops/ tasks detected. Link your orca-agent folder in the ORCA tab.'
          : `No tasks in "${state.taskStageFilter}".`;
      listEl.appendChild(hint);
      return;
    }

    for (const item of filtered) {
      const card = document.createElement('div');
      card.className = `orca-task-card ${item.stage}`;

      const head = document.createElement('div');
      head.className = 'orca-task-head';

      const titleWrap = document.createElement('span');
      titleWrap.className = 'orca-task-title';
      titleWrap.title = `${item.id}: ${item.title}`;

      const idSpan = document.createElement('span');
      idSpan.className = 'orca-task-id';
      idSpan.textContent = item.id;

      titleWrap.append(idSpan, document.createTextNode(item.title));

      const stagePill = document.createElement('span');
      stagePill.className = `stage-pill ${item.stage}`;
      stagePill.textContent = item.stage === 'in-progress' ? 'WIP' : item.stage;

      head.append(titleWrap, stagePill);

      const meta = document.createElement('div');
      meta.className = 'orca-task-meta';
      const metaLeftParts = [];
      if (item.assignedRole) metaLeftParts.push(item.assignedRole);
      if (item.hasWorktree) metaLeftParts.push('worktree');
      if (item.attempts > 0) metaLeftParts.push(`${item.attempts} try`);
      const leftSpan = document.createElement('span');
      leftSpan.textContent = metaLeftParts.join(' · ') || 'queued';

      const rightSpan = document.createElement('span');
      rightSpan.textContent =
        item.checklistTotal > 0
          ? `${item.checklistDone}/${item.checklistTotal} (${item.progressPercent}%)`
          : `${item.progressPercent}%`;

      meta.append(leftSpan, rightSpan);

      const track = document.createElement('div');
      track.className = 'mini-progress-track';
      const fill = document.createElement('div');
      fill.className = `mini-progress-fill ${item.stage}`;
      fill.style.width = `${Math.min(100, item.progressPercent)}%`;
      track.appendChild(fill);

      card.append(head, meta, track);
      listEl.appendChild(card);
    }
  }

  // --- Main Telemetry Handler ---
  function handleTelemetry(data) {
    const cpu = Math.round(data.cpuPercent || 0);
    const ram = Math.round(data.memPercent || 0);

    // Apply Eco / AI Yield visual optimizations immediately
    if (typeof data.powerMode === 'string') {
      syncPowerButtons(data.powerMode);
    }
    if (typeof data.ecoActive === 'boolean') {
      applyEcoVisualState(data.ecoActive);
    }

    // Pill metrics (always visible)
    document.getElementById('pill-cpu').textContent = `${cpu}%`;
    document.getElementById('pill-ram').textContent = `${ram}%`;
    document.getElementById('hud-os-badge').textContent = data.platform || 'OS';

    // Status dot color
    pillDot.classList.remove('warn', 'alert');
    if (cpu >= 85 || ram >= 90 || (data.orca?.summary?.escalatedCount || 0) > 0) {
      pillDot.classList.add('alert');
    } else if (cpu >= 65 || ram >= 78) {
      pillDot.classList.add('warn');
    }

    // History buffer
    state.cpuHistory.push(data.cpuPercent);
    state.ramHistory.push(data.memPercent);
    if (state.cpuHistory.length > 30) state.cpuHistory.shift();
    if (state.ramHistory.length > 30) state.ramHistory.shift();

    // Update SYS tab DOM only when SYS tab is visible (saves layout/paint CPU!)
    if (state.hudOpen && state.activeTab === 'sys') {
      document.getElementById('sys-cpu-val').textContent = `${data.cpuPercent.toFixed(1)}%`;
      document.getElementById('sys-cores').textContent = `(${data.cpuCores} cores)`;
      document.getElementById('bar-cpu').style.width = `${Math.min(100, data.cpuPercent)}%`;

      document.getElementById('sys-ram-val').textContent = `${data.memPercent.toFixed(1)}%`;
      document.getElementById('sys-ram-detail').textContent = `${data.memUsedGb} / ${data.memTotalGb} GB`;
      document.getElementById('bar-ram').style.width = `${Math.min(100, data.memPercent)}%`;

      if (typeof data.diskPercent === 'number') {
        document.getElementById('sys-disk-val').textContent = `${data.diskPercent.toFixed(0)}%`;
        document.getElementById('sys-disk-detail').textContent = `${data.diskUsedGb}/${data.diskTotalGb} GB`;
      }

      document.getElementById('sys-net-down').textContent = `↓ ${formatRate(data.netRxSec)}`;
      document.getElementById('sys-net-up').textContent = `↑ ${formatRate(data.netTxSec)}`;

      if (data.hasBattery && typeof data.batteryPercent === 'number') {
        document.getElementById('sys-third-label').textContent = 'BATTERY';
        document.getElementById('sys-third-val').textContent = `${data.batteryPercent}%`;
        document.getElementById('sys-third-sub').textContent = data.batteryCharging ? 'Charging ⚡' : 'On Battery';
      } else {
        document.getElementById('sys-third-label').textContent = 'UPTIME';
        document.getElementById('sys-third-val').textContent = formatUptime(data.uptimeSec || 0);
        document.getElementById('sys-third-sub').textContent = `Load ${data.loadAvg1m}`;
      }

      const topProcsEl = document.getElementById('sys-top-procs');
      if (topProcsEl) {
        if (Array.isArray(data.topProcesses) && data.topProcesses.length > 0) {
          const list = data.topProcesses.map((p) => `${p.name} ${p.cpu}%`).join(' · ');
          topProcsEl.textContent = `TOP CPU: ${list}`;
        } else {
          topProcsEl.textContent = 'TOP CPU: System idle';
        }
      }

      const helperEl = document.getElementById('sys-helper-stats');
      if (helperEl && data.helperStats) {
        const modeTag = state.ecoActive
          ? state.powerMode === 'eco'
            ? 'ECO'
            : 'AI YIELD'
          : 'STD';
        helperEl.textContent = `HELPER: ${data.helperStats.cpuPercent.toFixed(1)}% CPU · ${data.helperStats.ramMb} MB RAM · ${modeTag}`;
      }

      renderSparkline(document.getElementById('cpu-spark-line'), state.cpuHistory);
      renderSparkline(document.getElementById('ram-spark-line'), state.ramHistory);
    }

    // Update Orca Sub-Agents & Orca Tasks
    if (data.orca) {
      renderOrcaAgents(data.orca);
      renderOrcaTasks(data.orca);
    }

    state.lastTelemetry = data;

    // Per-Gundam Auto-Reaction
    const autoStatusEl = document.getElementById('auto-react-status');
    const now = Date.now();
    if (cpu >= 25 || ram >= 72 || (data.orca?.summary?.workingCount || 0) > 0) {
      state.lastActivityAt = now;
    }

    if (state.autoReact && typeof window.resolveUnitReaction === 'function') {
      if (now < state.manualOverrideUntil) {
        if (autoStatusEl) {
          const left = Math.ceil((state.manualOverrideUntil - now) / 1000);
          autoStatusEl.textContent = `Manual lock (${left}s) • ${gundam.mode}`;
        }
        return;
      }

      const idleSec = Math.floor((now - state.lastActivityAt) / 1000);
      const reaction = window.resolveUnitReaction(state.unitId, data, idleSec);

      if (autoStatusEl) {
        const unitCode = window.GUNDAM_ROSTER[state.unitId]?.code || 'UNIT';
        autoStatusEl.textContent = `Auto: ${unitCode} → ${reaction.mode} (${reaction.reason})`;
      }

      if (reaction.mode !== state.autoOverrideMode) {
        state.autoOverrideMode = reaction.mode;
        gundam.setMode(reaction.mode);
        syncAnimButtons(reaction.mode);
        if (reaction.quip && now - state.lastAlertAt > 15000) {
          state.lastAlertAt = now;
          say(reaction.quip, 3400);
        }
      }
    } else if (autoStatusEl) {
      autoStatusEl.textContent = 'Auto-react paused (manual mode)';
    }
  }

  // --- Pomodoro Mission Timer ---
  const focus = {
    totalSec: 25 * 60,
    remainingSec: 25 * 60,
    running: false,
    timerId: null,
    label: 'TACTICAL FOCUS MISSION',
  };

  const focusClockEl = document.getElementById('focus-clock');
  const focusPhaseEl = document.getElementById('focus-phase-label');
  const btnFocusStart = document.getElementById('btn-focus-start');

  function renderFocusClock() {
    const m = String(Math.floor(focus.remainingSec / 60)).padStart(2, '0');
    const s = String(focus.remainingSec % 60).padStart(2, '0');
    const timeStr = `${m}:${s}`;
    focusClockEl.textContent = timeStr;
    focusPhaseEl.textContent = focus.label;
    btnFocusStart.textContent = focus.running ? 'Pause Mission' : 'Launch Mission';

    const pillTimerEl = document.getElementById('pill-focus-timer');
    if (pillTimerEl) {
      if (focus.running) {
        pillTimerEl.textContent = `⏱ ${timeStr}`;
        pillTimerEl.classList.remove('hidden');
      } else {
        pillTimerEl.classList.add('hidden');
      }
    }
  }

  function stopFocusTimer() {
    focus.running = false;
    if (focus.timerId) {
      clearInterval(focus.timerId);
      focus.timerId = null;
    }
    renderFocusClock();
  }

  btnFocusStart.addEventListener('click', () => {
    if (focus.running) {
      stopFocusTimer();
      return;
    }
    focus.running = true;
    renderFocusClock();
    if (focus.totalSec <= 5 * 60) {
      setAnimationMode('sleep', false);
      say('Cooling break started. Entering standby.', 2600);
    } else {
      setAnimationMode('dragoon_orbit', false);
      say('Focus sortie launched! DRAGOON perimeter active.', 2800);
    }

    focus.timerId = setInterval(() => {
      focus.remainingSec -= 1;
      if (focus.remainingSec <= 0) {
        focus.remainingSec = 0;
        stopFocusTimer();
        setAnimationMode('full_burst', false);
        if (sfx && state.sfxEnabled) sfx.play('complete');
        say('Mission complete! Great work, Pilot!', 5000);
        if (api) {
          api.notify('Orca Agent Mission Complete', `${focus.label} finished!`);
        }
        setTimeout(() => {
          if (gundam.mode === 'full_burst') setAnimationMode('idle', false);
        }, 5500);
      } else {
        renderFocusClock();
      }
    }, 1000);
  });

  document.getElementById('btn-focus-reset').addEventListener('click', () => {
    stopFocusTimer();
    focus.remainingSec = focus.totalSec;
    renderFocusClock();
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopFocusTimer();
      const mins = parseInt(btn.dataset.mins, 10) || 25;
      focus.totalSec = mins * 60;
      focus.remainingSec = mins * 60;
      focus.label = btn.dataset.label || 'TACTICAL FOCUS MISSION';
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderFocusClock();
    });
  });

  // --- Personal Quick Tactical Tasks ---
  let tasks = [];
  try {
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY_TASKS) || '[]');
    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }

  if (tasks.length === 0) {
    tasks = [
      { id: 1, text: 'Review local Orca sub-agent queue', done: false },
      { id: 2, text: 'Complete one 25m Focus Mission', done: false },
    ];
  }

  const taskListEl = document.getElementById('task-list');
  const taskForm = document.getElementById('task-form');
  const taskInput = document.getElementById('task-input');

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }

  function renderTasks() {
    taskListEl.innerHTML = '';
    tasks.forEach((item) => {
      const li = document.createElement('li');
      li.className = `task-item${item.done ? ' done' : ''}`;

      const left = document.createElement('label');
      left.className = 'task-left';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.done;
      cb.addEventListener('change', () => {
        item.done = cb.checked;
        saveTasks();
        renderTasks();
        if (item.done) {
          gundam.triggerSalute();
          say('Objective completed!', 2000);
        }
      });

      const span = document.createElement('span');
      span.className = 'task-label';
      span.textContent = item.text;

      left.appendChild(cb);
      left.appendChild(span);

      const del = document.createElement('button');
      del.className = 'task-del';
      del.textContent = '✕';
      del.title = 'Remove objective';
      del.addEventListener('click', () => {
        tasks = tasks.filter((t) => t.id !== item.id);
        saveTasks();
        renderTasks();
      });

      li.appendChild(left);
      li.appendChild(del);
      taskListEl.appendChild(li);
    });
  }

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;
    tasks.unshift({ id: Date.now(), text, done: false });
    taskInput.value = '';
    saveTasks();
    renderTasks();
  });

  renderTasks();
  renderFocusClock();

  // --- Desktop Edge Patrol Loop ---
  let patrolTickAccum = 0;
  async function stepDesktopPatrol(dt) {
    if (!state.patrolMove || !api || dragging) return;
    patrolTickAccum += dt;
    if (patrolTickAccum < 0.08) return;
    patrolTickAccum = 0;

    const [bounds, workArea] = await Promise.all([api.getWindowBounds(), api.getWorkArea()]);
    if (!bounds || !workArea) return;

    const speed = 3.2;
    let nextX = bounds.x + state.patrolDir * speed;
    const minX = workArea.x + 8;
    const maxX = workArea.x + workArea.width - bounds.width - 8;

    if (nextX <= minX) {
      nextX = minX;
      state.patrolDir = 1;
      gundam.setFacing(1);
    } else if (nextX >= maxX) {
      nextX = maxX;
      state.patrolDir = -1;
      gundam.setFacing(-1);
    }
    api.moveWindow(nextX, bounds.y);
  }

  // --- GitHub Release Update Checker ---
  const btnUpdate = document.getElementById('btn-check-update');
  let latestUpdateInfo = null;
  let appVersionStr = '';
  let updateBusy = false;

  function applyUpdateStatus(info, announce = false) {
    if (!info || !btnUpdate) return;
    latestUpdateInfo = info;
    const ver = info.currentVersion || appVersionStr || '';
    if (info.ok && info.hasUpdate && info.pendingBuild) {
      btnUpdate.classList.add('available');
      btnUpdate.textContent = `Building v${info.latestVersion}`;
      btnUpdate.title = `v${info.latestVersion} is tagged on GitHub; installers are still building (click to view)`;
      if (announce) {
        say(`v${info.latestVersion} is tagged on GitHub — installers are still building!`, 4200);
      }
    } else if (info.ok && info.hasUpdate) {
      btnUpdate.classList.add('available');
      btnUpdate.textContent = `Update v${info.latestVersion} ↓`;
      btnUpdate.title = info.assetName
        ? `Download ${info.assetName} from GitHub Releases`
        : `Open GitHub Release v${info.latestVersion}`;
      if (announce) {
        say(`New update v${info.latestVersion} available on GitHub!`, 4200);
      }
    } else if (info.ok) {
      btnUpdate.classList.remove('available');
      btnUpdate.textContent = `v${ver} ✓`;
      btnUpdate.title = 'Up to date with GitHub Releases (click to re-check)';
      if (announce) {
        say(`Already on latest version (v${ver}).`, 2600);
      }
    } else {
      // Always restore button label on error so it never stays stuck on "Checking..."
      btnUpdate.classList.remove('available');
      btnUpdate.textContent = ver ? `v${ver} !` : 'Retry ↻';
      btnUpdate.title = `Update check failed: ${info.error || 'Network error'} (click to retry)`;
      if (announce) {
        say(`Update check failed: ${info.error || 'Could not reach GitHub.'}`, 3400);
      }
    }
  }

  if (api && typeof api.getAppVersion === 'function' && btnUpdate) {
    api.getAppVersion().then((v) => {
      if (v) {
        appVersionStr = v;
        if (!latestUpdateInfo) btnUpdate.textContent = `v${v}`;
      }
    });
  }

  if (btnUpdate) {
    btnUpdate.addEventListener('click', async () => {
      if (!api || updateBusy) return;
      updateBusy = true;
      try {
        if (latestUpdateInfo && latestUpdateInfo.ok && latestUpdateInfo.hasUpdate) {
          if (latestUpdateInfo.hasDirectAsset && typeof api.downloadUpdate === 'function') {
            btnUpdate.textContent = 'Downloading 0%';
            say(`Downloading ${latestUpdateInfo.assetName}...`, 4000);
            const dl = await api.downloadUpdate(latestUpdateInfo.downloadUrl, latestUpdateInfo.assetName);
            if (dl && dl.ok) {
              btnUpdate.textContent = 'Downloaded ✓';
              say('Update downloaded to Downloads & opened!', 4500);
            } else {
              btnUpdate.textContent = `Update v${latestUpdateInfo.latestVersion} ↓`;
              say(`Direct download failed (${dl?.error || 'error'}) — opening GitHub Releases.`, 3800);
              api.openExternalUrl(latestUpdateInfo.releaseUrl);
            }
            return;
          }
          api.openExternalUrl(latestUpdateInfo.releaseUrl || latestUpdateInfo.downloadUrl);
          return;
        }
        btnUpdate.textContent = 'Checking...';
        const res = await api.checkForUpdates();
        applyUpdateStatus(res, true);
      } catch (err) {
        applyUpdateStatus({ ok: false, currentVersion: appVersionStr, error: err?.message || 'Check failed' }, true);
      } finally {
        updateBusy = false;
      }
    });
  }

  // --- Electron IPC Wiring (or browser preview fallback) ---
  if (api) {
    api.onTelemetry(handleTelemetry);
    if (typeof api.onUpdateStatus === 'function') {
      api.onUpdateStatus((info) => applyUpdateStatus(info, Boolean(info?.hasUpdate)));
    }
    if (typeof api.onUpdateProgress === 'function' && btnUpdate) {
      api.onUpdateProgress((p) => {
        if (typeof p?.percent === 'number') {
          btnUpdate.textContent = `Downloading ${p.percent}%`;
        }
      });
    }
    api.onCommand(({ type, payload }) => {
      if (type === 'toggle-hud') {
        toggleHud();
      } else if (type === 'open-tab' && payload?.tab) {
        toggleHud(true, payload.tab);
      } else if (type === 'set-animation' && payload?.mode) {
        setAnimationMode(payload.mode, true);
      } else if (type === 'set-unit' && payload?.unitId) {
        setUnit(payload.unitId, true);
      } else if (type === 'sync-auto-launch') {
        chkAutoLaunch.checked = Boolean(payload?.enabled);
      } else if (type === 'sync-power-mode' && payload?.powerMode) {
        syncPowerButtons(payload.powerMode);
      } else if (type === 'set-ghost-lock') {
        state.ghostLocked = Boolean(payload?.locked);
        say(state.ghostLocked ? 'Click-through Ghost Mode locked.' : 'Interactive control restored.');
      }
    });
  } else {
    // Standalone browser preview fallback
    const pushMock = () => {
      handleTelemetry({
        platform: 'Preview',
        uptimeSec: 18420,
        cpuCores: 10,
        cpuPercent: 28 + Math.random() * 16,
        memPercent: 62 + Math.random() * 6,
        memUsedGb: 19.8,
        memTotalGb: 32.0,
        diskPercent: 54,
        diskUsedGb: 268,
        diskTotalGb: 500,
        netRxSec: 142000,
        netTxSec: 28000,
        hasBattery: false,
        loadAvg1m: 1.82,
        helperStats: { cpuPercent: 0.7, ramMb: 74 },
        powerMode: state.powerMode,
        ecoActive: state.powerMode !== 'standard',
        orca: {
          workspaceName: 'orca-agent',
          workspacePath: '/workspace/orca-agent',
          ollamaOnline: true,
          litellmOnline: true,
          mcpOnline: true,
          summary: {
            workingCount: 1,
            loadedCount: 1,
            totalAgents: 2,
            loadedModelsCount: 1,
            aiCpuPercent: 44.2,
            aiRamGb: 21.5,
            unifiedMemoryGb: 32,
            safePeakGb: 27.5,
            escalatedCount: 0,
            aiProcessingActive: true,
          },
          agents: [
            {
              id: 'orca-coder',
              name: 'orca-coder',
              role: 'coder',
              status: 'working',
              model: 'qwen3.6:35b-a3b',
              route: 'orca-local-coder',
              cpuPercent: 44.2,
              ramMb: 22016,
              currentTaskId: 'T-001',
              activeTools: ['delegate_local', 'worktree_exec:test'],
              allowedTools: ['repo_map', 'task_queue', 'worktree_exec', 'diff_summary'],
            },
            {
              id: 'orca-verifier',
              name: 'orca-verifier',
              role: 'verifier',
              status: 'idle',
              model: 'gemma4:12b',
              route: 'orca-local-verifier',
              cpuPercent: 0,
              ramMb: 0,
              currentTaskId: null,
              activeTools: [],
              allowedTools: ['diff_summary', 'worktree_exec', 'task_queue', 'trace_log'],
            },
          ],
          tasks: {
            counts: { backlog: 1, 'in-progress': 1, reviews: 0, escalations: 0, done: 1 },
            total: 3,
            done: 1,
            active: 1,
            escalated: 0,
            overallProgressPercent: 48,
            items: [
              { id: 'T-001', title: 'Verify local coder and verifier pipeline', stage: 'in-progress', progressPercent: 45, hasWorktree: true, assignedRole: 'orca-coder', attempts: 1, checklistDone: 0, checklistTotal: 0 },
              { id: 'T-002', title: 'Add smoke suite cases', stage: 'backlog', progressPercent: 0, hasWorktree: false, assignedRole: null, attempts: 0, checklistDone: 0, checklistTotal: 0 },
              { id: 'T-000', title: 'Bootstrap Orca workspace', stage: 'done', progressPercent: 100, hasWorktree: false, assignedRole: null, attempts: 1, checklistDone: 2, checklistTotal: 2 },
            ],
          },
        },
      });
    };
    pushMock();
    setInterval(pushMock, 2500);
  }

  // --- True Low-CPU Adaptive Render Scheduler (yields CPU/GPU to local AI!) ---
  let lastFrameTs = performance.now();
  let frameTimerId = null;
  let rafId = null;

  function computeTargetFps() {
    if (state.ecoActive) {
      if (dragging) return 24;
      if (gundam.mode === 'sleep') return 3;
      if (gundam.mode === 'idle') return 6;
      return 12;
    }
    if (state.powerMode === 'standard') {
      if (dragging || (gundam.mode !== 'idle' && gundam.mode !== 'sleep')) return 50;
      if (gundam.mode === 'sleep') return 10;
      return 24;
    }
    // Default AI Yield (when AI is currently idle)
    if (dragging) return 45;
    if (gundam.mode === 'sleep') return 6;
    if (gundam.mode === 'idle') return 18;
    return 30;
  }

  function scheduleNextFrame() {
    if (document.hidden) return;
    const fps = computeTargetFps();
    const delayMs = Math.max(16, Math.round(1000 / fps));
    if (fps >= 30) {
      rafId = requestAnimationFrame(renderTick);
    } else {
      // Sleep timer avoids waking Chromium's compositor 60 times/second when idle or yielding to AI!
      frameTimerId = setTimeout(() => {
        rafId = requestAnimationFrame(renderTick);
      }, delayMs);
    }
  }

  function renderTick(ts) {
    rafId = null;
    if (document.hidden) return;
    const dt = (ts - lastFrameTs) / 1000;
    lastFrameTs = ts;
    gundam.update(dt);
    gundam.render();
    stepDesktopPatrol(dt);
    scheduleNextFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frameTimerId) {
        clearTimeout(frameTimerId);
        frameTimerId = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      lastFrameTs = performance.now();
      scheduleNextFrame();
    }
  });

  scheduleNextFrame();

  // Welcome greeting
  setTimeout(() => {
    say('Orca Agent online — ZGMF-X20A Strike Freedom ready!', 3600);
  }, 600);
})();
