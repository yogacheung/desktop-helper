(() => {
  const api = window.strikeFreedomAPI || null;

  const canvas = document.getElementById('gundam-canvas');
  const gundam = new window.StrikeFreedomRenderer(canvas);
  const sfx = typeof window.GundamSFX === 'function' ? new window.GundamSFX() : null;

  const speechBubble = document.getElementById('speech-bubble');
  const speechText = document.getElementById('speech-text');
  const hudDrawer = document.getElementById('hud-drawer');
  const statusPill = document.getElementById('status-pill');
  const pillDot = document.getElementById('pill-status-dot');

  const STORAGE_KEY_TASKS = 'sf_tactical_tasks_v1';
  const STORAGE_KEY_PREFS = 'sf_prefs_v1';
  const BUILTIN_UNITS = ['strike_freedom', 'infinite_justice', 'destiny', 'akatsuki', 'kira', 'lacus'];
  let unitOrder = [...BUILTIN_UNITS];

  const state = {
    hudOpen: false,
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
        })
      );
    } catch {
      // ignore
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

    // Ensure current animation is valid for the newly selected character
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
      // Give manual selections a 12-second grace period before auto-react resumes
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

  function toggleHud(force) {
    state.hudOpen = typeof force === 'boolean' ? force : !state.hudOpen;
    hudDrawer.classList.toggle('hidden', !state.hudOpen);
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
    gundam.setPointerLook(e.clientX, e.clientY);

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
      // Single click on Strike Freedom -> playful salute or cycle reaction!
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
  document.getElementById('btn-cycle-unit').addEventListener('click', () => {
    const idx = (unitOrder.indexOf(state.unitId) + 1) % unitOrder.length;
    setUnit(unitOrder[idx], true);
  });
  document.querySelectorAll('.unit-card').forEach((card) => {
    card.addEventListener('click', () => setUnit(card.dataset.unit, true));
  });

  async function loadAndRenderCustomUnits(announce = false) {
    if (!api || typeof api.getCustomUnits !== 'function') return;
    const customList = await api.getCustomUnits();
    const grid = document.getElementById('unit-grid');
    if (!grid) return;

    // Remove previously rendered custom cards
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
    tabBtn.addEventListener('click', () => {
      const tab = tabBtn.dataset.tab;
      document.querySelectorAll('.hud-tab').forEach((b) => {
        b.classList.toggle('active', b === tabBtn);
        b.setAttribute('aria-selected', String(b === tabBtn));
      });
      document.querySelectorAll('.hud-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `panel-${tab}`);
      });
    });
  });

  // Animation buttons are dynamically wired in renderAnimGridForUnit()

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

  // --- Formatting Helpers & Telemetry Rendering ---
  function formatRate(bytesPerSec) {
    if (!bytesPerSec || bytesPerSec < 1024) return `${Math.round(bytesPerSec || 0)} B/s`;
    if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
  }

  function formatUptime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
    return `${h}h ${m}m`;
  }

  function renderSparkline(polylineEl, values) {
    if (!values.length) return;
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

  function handleTelemetry(data) {
    const cpu = Math.round(data.cpuPercent || 0);
    const ram = Math.round(data.memPercent || 0);

    document.getElementById('pill-cpu').textContent = `${cpu}%`;
    document.getElementById('pill-ram').textContent = `${ram}%`;
    document.getElementById('sys-cpu-val').textContent = `${data.cpuPercent.toFixed(1)}%`;
    document.getElementById('sys-cores').textContent = `(${data.cpuCores} cores)`;
    document.getElementById('bar-cpu').style.width = `${Math.min(100, data.cpuPercent)}%`;

    document.getElementById('sys-ram-val').textContent = `${data.memPercent.toFixed(1)}%`;
    document.getElementById('sys-ram-detail').textContent = `${data.memUsedGb} / ${data.memTotalGb} GB`;
    document.getElementById('bar-ram').style.width = `${Math.min(100, data.memPercent)}%`;

    document.getElementById('hud-os-badge').textContent = data.platform || 'OS';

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

    // Status dot color
    pillDot.classList.remove('warn', 'alert');
    if (cpu >= 85 || ram >= 90) {
      pillDot.classList.add('alert');
    } else if (cpu >= 65 || ram >= 78) {
      pillDot.classList.add('warn');
    }

    // Sparkline history
    state.cpuHistory.push(data.cpuPercent);
    state.ramHistory.push(data.memPercent);
    if (state.cpuHistory.length > 30) state.cpuHistory.shift();
    if (state.ramHistory.length > 30) state.ramHistory.shift();
    renderSparkline(document.getElementById('cpu-spark-line'), state.cpuHistory);
    renderSparkline(document.getElementById('ram-spark-line'), state.ramHistory);
    state.lastTelemetry = data;

    // Per-Gundam Auto-Reaction to Idle, CPU %, RAM %, and Battery
    const autoStatusEl = document.getElementById('auto-react-status');
    const now = Date.now();
    if (cpu >= 25 || ram >= 72) {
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
        if (reaction.quip && now - state.lastAlertAt > 12000) {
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
          api.notify('Strike Freedom Mission Complete', `${focus.label} finished!`);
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

  // --- Tactical Tasks / Scratchpad ---
  let tasks = [];
  try {
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY_TASKS) || '[]');
    if (!Array.isArray(tasks)) tasks = [];
  } catch {
    tasks = [];
  }

  if (tasks.length === 0) {
    tasks = [
      { id: 1, text: 'Check system telemetry & CPU load', done: false },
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
    if (patrolTickAccum < 0.05) return;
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

  function applyUpdateStatus(info, announce = false) {
    if (!info || !btnUpdate) return;
    latestUpdateInfo = info;
    if (info.ok && info.hasUpdate) {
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
      btnUpdate.textContent = `v${info.currentVersion} ✓`;
      btnUpdate.title = 'Up to date with GitHub Releases (click to re-check)';
      if (announce) {
        say(`Already on latest version (v${info.currentVersion}).`, 2600);
      }
    } else if (announce) {
      say('Could not reach GitHub Releases right now.', 2800);
    }
  }

  if (api && typeof api.getAppVersion === 'function' && btnUpdate) {
    api.getAppVersion().then((v) => {
      if (v) btnUpdate.textContent = `v${v}`;
    });
  }

  if (btnUpdate) {
    btnUpdate.addEventListener('click', async () => {
      if (!api) return;
      if (latestUpdateInfo && latestUpdateInfo.hasUpdate) {
        if (latestUpdateInfo.hasDirectAsset && typeof api.downloadUpdate === 'function') {
          btnUpdate.textContent = 'Downloading 0%';
          say(`Downloading ${latestUpdateInfo.assetName}...`, 4000);
          const dl = await api.downloadUpdate(latestUpdateInfo.downloadUrl, latestUpdateInfo.assetName);
          if (dl && dl.ok) {
            btnUpdate.textContent = 'Downloaded ✓';
            say('Update downloaded to Downloads & opened!', 4500);
          } else {
            btnUpdate.textContent = `Update v${latestUpdateInfo.latestVersion} ↓`;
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
      } else if (type === 'set-animation' && payload?.mode) {
        setAnimationMode(payload.mode, true);
      } else if (type === 'set-unit' && payload?.unitId) {
        setUnit(payload.unitId, true);
      } else if (type === 'sync-auto-launch') {
        chkAutoLaunch.checked = Boolean(payload?.enabled);
      } else if (type === 'set-ghost-lock') {
        state.ghostLocked = Boolean(payload?.locked);
        say(state.ghostLocked ? 'Click-through Ghost Mode locked.' : 'Interactive control restored.');
      }
    });
  } else {
    // Standalone browser preview fallback for testing/screenshots
    const pushMock = () => {
      handleTelemetry({
        platform: 'Preview',
        uptimeSec: 18420,
        cpuCores: 10,
        cpuPercent: 18 + Math.random() * 24,
        memPercent: 48 + Math.random() * 8,
        memUsedGb: 8.2,
        memTotalGb: 16.0,
        diskPercent: 54,
        diskUsedGb: 268,
        diskTotalGb: 500,
        netRxSec: 142000 + Math.random() * 80000,
        netTxSec: 28000 + Math.random() * 15000,
        hasBattery: true,
        batteryPercent: 84,
        batteryCharging: true,
        loadAvg1m: 1.42,
      });
    };
    pushMock();
    setInterval(pushMock, 1500);
  }

  // --- Adaptive Low-Power Animation Loop (60 FPS active / 30 FPS idle / 15 FPS sleep) ---
  let lastFrameTs = performance.now();
  let lastRenderTs = performance.now();
  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.hidden) return;

    const targetFps =
      dragging || (gundam.mode !== 'idle' && gundam.mode !== 'sleep')
        ? 60
        : gundam.mode === 'sleep'
          ? 15
          : 30;
    const minInterval = 1000 / targetFps;
    if (ts - lastRenderTs < minInterval - 1) return;

    const dt = (ts - lastFrameTs) / 1000;
    lastFrameTs = ts;
    lastRenderTs = ts;
    gundam.update(dt);
    gundam.render();
    stepDesktopPatrol(dt);
  }
  requestAnimationFrame(frame);

  // Welcome greeting
  setTimeout(() => {
    say('ZGMF-X20A Strike Freedom online. Ready to assist!', 3800);
  }, 600);
})();
