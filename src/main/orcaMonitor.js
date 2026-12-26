const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const { execFile } = require('node:child_process');

const TASK_STAGES = ['backlog', 'in-progress', 'reviews', 'escalations', 'done'];
const SAFE_TASK_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_TEXT_FILE_BYTES = 256 * 1024; // 256 KB safety cap for config/task/trace reads
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isLoopbackHost(host) {
  return LOOPBACK_HOSTS.has(String(host || '').trim().toLowerCase());
}

/**
 * Safely read a UTF-8 file inside `rootDir`, rejecting symlinks that escape `rootDir`
 * and files exceeding `maxBytes`.
 */
function readFileSafe(rootDir, filePath, maxBytes = MAX_TEXT_FILE_BYTES) {
  try {
    const rootReal = fs.realpathSync(rootDir);
    const fileReal = fs.realpathSync(filePath);
    const rel = path.relative(rootReal, fileReal);
    if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
    const st = fs.statSync(fileReal);
    if (!st.isFile() || st.size > maxBytes) return null;
    return { content: fs.readFileSync(fileReal, 'utf8'), stats: st };
  } catch {
    return null;
  }
}

const STAGE_PROGRESS_DEFAULTS = {
  backlog: 0,
  'in-progress': 45,
  reviews: 80,
  escalations: 50,
  done: 100,
};

const DEFAULT_ORCA_CONFIG = {
  host: 'localhost',
  unifiedMemoryGb: Math.max(8, Math.round(os.totalmem() / 1024 ** 3)),
  safePeakGb: null,
  litellmUrl: 'http://127.0.0.1:4000',
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaBackend: 'mlx',
  maxLoadedModels: 1,
  coderRoute: 'orca-local-coder',
  verifierRoute: 'orca-local-verifier',
  specialistRoute: 'orca-local-specialist',
  coderModel: 'qwen3.6:35b-a3b',
  verifierModel: 'gemma4:12b',
  specialistModel: 'mlx-community/gemma-4-12b-it-4bit',
  mcpHost: '127.0.0.1',
  mcpPort: 8765,
  enabledTools: [
    'repo_map',
    'task_queue',
    'worktree_exec',
    'diff_summary',
    'delegate_local',
    'trace_log',
  ],
};

const DEFAULT_ROLE_CONTRACTS = {
  coder: {
    id: 'orca-coder',
    name: 'orca-coder',
    role: 'coder',
    route: 'orca-local-coder',
    access: 'read-write-worktree',
    allowedTools: ['repo_map', 'task_queue', 'worktree_exec', 'diff_summary'],
  },
  verifier: {
    id: 'orca-verifier',
    name: 'orca-verifier',
    role: 'verifier',
    route: 'orca-local-verifier',
    access: 'read-only',
    allowedTools: ['diff_summary', 'worktree_exec', 'task_queue', 'trace_log'],
  },
};

/**
 * Minimal YAML key-value + flat list parser (zero external dependencies).
 */
function parseSimpleYaml(text) {
  const result = {};
  if (!text || typeof text !== 'string') return result;
  let currentListKey = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const cleaned = rawLine.replace(/#.*$/, '').trimEnd();
    if (!cleaned.trim()) continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    const trimmed = cleaned.trim();
    if (indent === 0 && trimmed.includes(':')) {
      const idx = trimmed.indexOf(':');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!val) {
        result[key] = [];
        currentListKey = key;
      } else {
        currentListKey = null;
        if (/^-?\d+$/.test(val)) {
          result[key] = parseInt(val, 10);
        } else if (/^-?\d+\.\d+$/.test(val)) {
          result[key] = parseFloat(val);
        } else if (val === 'true' || val === 'false') {
          result[key] = val === 'true';
        } else {
          result[key] = val.replace(/^['"]|['"]$/g, '');
        }
      }
    } else if (currentListKey && trimmed.startsWith('- ')) {
      result[currentListKey].push(trimmed.slice(2).trim().replace(/^['"]|['"]$/g, ''));
    }
  }
  return result;
}

/**
 * Parse YAML frontmatter block (`--- ... ---`) from agent contract markdown files.
 */
function parseFrontmatter(markdown) {
  if (!markdown || typeof markdown !== 'string') return {};
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  return parseSimpleYaml(match[1]);
}

/**
 * Check if a directory looks like an Orca-Agent workspace.
 */
function isOrcaWorkspace(dirPath) {
  if (!dirPath || typeof dirPath !== 'string') return false;
  try {
    if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) return false;
    const markers = [
      path.join(dirPath, 'ops'),
      path.join(dirPath, 'config', 'toolbox.yaml'),
      path.join(dirPath, 'config', 'toolbox.default.yaml'),
      path.join(dirPath, 'config', 'models.yaml'),
      path.join(dirPath, 'agents', 'orca-coder.md'),
    ];
    let hits = 0;
    for (const m of markers) {
      if (fs.existsSync(m)) hits += 1;
    }
    return hits >= 2;
  } catch {
    return false;
  }
}

/**
 * Auto-discover an Orca-Agent workspace on the local machine.
 */
function discoverOrcaWorkspace(preferredPaths = []) {
  const candidates = [];
  for (const p of preferredPaths) {
    if (p) candidates.push(p);
  }
  const cwd = process.cwd();
  const home = os.homedir();
  candidates.push(
    path.resolve(cwd, '..', 'orca-agent'),
    path.join(home, 'WorkDesk', 'orca-agent'),
    path.join(home, 'orca-agent'),
    path.join(home, 'Projects', 'orca-agent'),
    path.join(home, 'workspace', 'orca-agent')
  );

  const seen = new Set();
  for (const raw of candidates) {
    const resolved = path.resolve(raw);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    if (isOrcaWorkspace(resolved)) return resolved;
  }
  return null;
}

/**
 * Load Orca configuration, role contracts, and toolbox config from a workspace.
 */
function loadWorkspaceConfig(workspacePath) {
  const cfg = {
    ...DEFAULT_ORCA_CONFIG,
    roles: {
      coder: { ...DEFAULT_ROLE_CONTRACTS.coder },
      verifier: { ...DEFAULT_ROLE_CONTRACTS.verifier },
    },
  };

  if (!workspacePath) {
    cfg.safePeakGb = Math.round(cfg.unifiedMemoryGb * 0.85 * 10) / 10;
    return cfg;
  }

  // 1. config/local.yaml (fallback config/local.example.yaml)
  for (const rel of ['config/local.example.yaml', 'config/local.yaml']) {
    const filePath = path.join(workspacePath, rel);
    const loaded = readFileSafe(workspacePath, filePath);
    if (!loaded) continue;
    const parsed = parseSimpleYaml(loaded.content);
    if (parsed.host) cfg.host = String(parsed.host);
    if (typeof parsed.unified_memory_gb === 'number') cfg.unifiedMemoryGb = parsed.unified_memory_gb;
    if (parsed.litellm_url) cfg.litellmUrl = String(parsed.litellm_url);
    if (parsed.ollama_url) cfg.ollamaUrl = String(parsed.ollama_url);
    if (parsed.ollama_backend) cfg.ollamaBackend = String(parsed.ollama_backend);
    if (typeof parsed.max_loaded_models === 'number') cfg.maxLoadedModels = parsed.max_loaded_models;
    if (parsed.coder_route) cfg.coderRoute = String(parsed.coder_route);
    if (parsed.verifier_route) cfg.verifierRoute = String(parsed.verifier_route);
    if (parsed.coder_model) cfg.coderModel = String(parsed.coder_model);
    if (parsed.verifier_model) cfg.verifierModel = String(parsed.verifier_model);
    if (parsed.mcp_host && isLoopbackHost(parsed.mcp_host)) cfg.mcpHost = String(parsed.mcp_host);
    if (typeof parsed.mcp_port === 'number' && parsed.mcp_port >= 1 && parsed.mcp_port <= 65535) {
      cfg.mcpPort = parsed.mcp_port;
    }
  }

  // 2. config/models.yaml (extract safe_peak_gb if present)
  const modelsLoaded = readFileSafe(workspacePath, path.join(workspacePath, 'config', 'models.yaml'));
  if (modelsLoaded) {
    const peakMatch = modelsLoaded.content.match(/safe_peak_gb:\s*([0-9.]+)/);
    if (peakMatch) cfg.safePeakGb = parseFloat(peakMatch[1]);
  }
  if (typeof cfg.safePeakGb !== 'number' || Number.isNaN(cfg.safePeakGb)) {
    cfg.safePeakGb = Math.round(cfg.unifiedMemoryGb * 0.85 * 10) / 10;
  }

  // 3. config/toolbox.yaml (fallback config/toolbox.default.yaml)
  for (const rel of ['config/toolbox.default.yaml', 'config/toolbox.yaml']) {
    const loaded = readFileSafe(workspacePath, path.join(workspacePath, rel));
    if (!loaded) continue;
    const parsed = parseSimpleYaml(loaded.content);
    if (Array.isArray(parsed.enabled_tools) && parsed.enabled_tools.length > 0) {
      cfg.enabledTools = parsed.enabled_tools.map(String);
    }
  }

  // 4. agents/*.md role contracts
  const agentsDir = path.join(workspacePath, 'agents');
  try {
    if (fs.existsSync(agentsDir) && fs.statSync(agentsDir).isDirectory()) {
      for (const file of fs.readdirSync(agentsDir)) {
        if (!file.endsWith('.md')) continue;
        const loaded = readFileSafe(workspacePath, path.join(agentsDir, file));
        if (!loaded) continue;
        const fm = parseFrontmatter(loaded.content);
        if (!fm.name) continue;
        const name = String(fm.name).slice(0, 48);
        const roleKey = name.includes('verifier')
          ? 'verifier'
          : name.includes('coder')
            ? 'coder'
            : name.replace(/^orca-/, '');
        cfg.roles[roleKey] = {
          id: name,
          name,
          role: roleKey,
          route: String(fm.model || cfg[`${roleKey}Route`] || `orca-local-${roleKey}`).slice(0, 64),
          access: String(fm.access || 'read-only').slice(0, 32),
          allowedTools: Array.isArray(fm.allowed_tools)
            ? fm.allowed_tools.map(String)
            : [...cfg.enabledTools],
        };
      }
    }
  } catch {
    // ignore
  }

  return cfg;
}

/**
 * Parse a task markdown card (`ops/<stage>/<id>.md`) for title, progress, and metadata.
 */
function parseTaskCard(taskId, stage, markdown, stats = null, hasWorktree = false) {
  const lines = String(markdown || '').split(/\r?\n/);
  const escapedId = escapeRegExp(taskId);
  let title = taskId;
  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) {
      title = h1[1].replace(new RegExp(`^(?:Escalation:\\s*|Review:\\s*)?${escapedId}[:\\s-]*`, 'i'), '').trim() || taskId;
      break;
    }
  }

  const createdMatch = markdown.match(/\*\*Created:\*\*\s*([^\s\n]+)/i);
  const attemptsMatch = markdown.match(/\*\*Local Attempts:\*\*\s*(\d+)/i);
  const updates = markdown.match(/^###\s+Update\b/gim);

  // Acceptance criteria / markdown checkboxes
  const checkedBoxes = (markdown.match(/^\s*[-*]\s+\[[xX]\]/gm) || []).length;
  const uncheckedBoxes = (markdown.match(/^\s*[-*]\s+\[\s\]/gm) || []).length;
  const checklistTotal = checkedBoxes + uncheckedBoxes;

  let progressPercent = STAGE_PROGRESS_DEFAULTS[stage] ?? 0;
  if (stage === 'done') {
    progressPercent = 100;
  } else if (checklistTotal > 0 && (stage === 'in-progress' || stage === 'reviews')) {
    const ratio = checkedBoxes / checklistTotal;
    if (stage === 'in-progress') {
      progressPercent = Math.round(25 + ratio * 50);
    } else {
      progressPercent = Math.round(70 + ratio * 25);
    }
  }

  let assignedRole = null;
  if (stage === 'in-progress') assignedRole = 'orca-coder';
  else if (stage === 'reviews') assignedRole = 'orca-verifier';
  else if (stage === 'escalations') assignedRole = 'orca-architect';

  return {
    id: taskId,
    title: title.slice(0, 72),
    stage,
    created: createdMatch ? createdMatch[1] : null,
    updatedAt: stats ? Math.round(stats.mtimeMs) : null,
    attempts: attemptsMatch ? parseInt(attemptsMatch[1], 10) : updates ? updates.length : 0,
    checklistDone: checkedBoxes,
    checklistTotal,
    progressPercent,
    hasWorktree,
    assignedRole,
  };
}

/**
 * Scan Orca `ops/` task queue and `.worktrees/` directory.
 */
function scanTaskQueue(workspacePath) {
  const counts = {
    backlog: 0,
    'in-progress': 0,
    reviews: 0,
    escalations: 0,
    done: 0,
  };
  const items = [];
  const activeWorktrees = [];

  if (!workspacePath) {
    return {
      counts,
      total: 0,
      done: 0,
      active: 0,
      escalated: 0,
      overallProgressPercent: 0,
      items,
      activeWorktrees,
    };
  }

  const wtRoot = path.join(workspacePath, '.worktrees');
  const wtSet = new Set();
  try {
    if (fs.existsSync(wtRoot) && fs.statSync(wtRoot).isDirectory()) {
      for (const entry of fs.readdirSync(wtRoot)) {
        if (entry.startsWith('.')) continue;
        const full = path.join(wtRoot, entry);
        if (fs.statSync(full).isDirectory()) {
          wtSet.add(entry);
          activeWorktrees.push(entry);
        }
      }
    }
  } catch {
    // ignore
  }

  const seenIds = new Map();
  // Stage priority if a task has both an in-progress card and a review/escalation report:
  // show highest-priority active stage while still counting accurately
  const scanOrder = ['escalations', 'reviews', 'in-progress', 'backlog', 'done'];

  for (const stage of scanOrder) {
    const dir = path.join(workspacePath, 'ops', stage);
    try {
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
      const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
      for (const file of files) {
        const id = path.basename(file, '.md');
        if (!SAFE_TASK_ID_RE.test(id)) continue;
        const loaded = readFileSafe(workspacePath, path.join(dir, file));
        if (!loaded) continue;
        const card = parseTaskCard(id, stage, loaded.content, loaded.stats, wtSet.has(id));
        if (!seenIds.has(id)) {
          seenIds.set(id, card);
          counts[stage] += 1;
          items.push(card);
        } else if (stage === 'in-progress' && seenIds.get(id).stage === 'reviews') {
          // Keep review stage as primary; preserve worktree flag
          seenIds.get(id).hasWorktree = seenIds.get(id).hasWorktree || card.hasWorktree;
        }
      }
    } catch {
      // ignore unreadable stage folder
    }
  }

  // Sort: escalations -> in-progress -> reviews -> backlog -> done
  const stageRank = { escalations: 0, 'in-progress': 1, reviews: 2, backlog: 3, done: 4 };
  items.sort((a, b) => {
    const r = (stageRank[a.stage] ?? 9) - (stageRank[b.stage] ?? 9);
    if (r !== 0) return r;
    return a.id.localeCompare(b.id);
  });

  const total = items.length;
  const done = counts.done;
  const active = counts['in-progress'] + counts.reviews;
  const escalated = counts.escalations;
  const overallProgressPercent =
    total > 0
      ? Math.round(items.reduce((acc, t) => acc + t.progressPercent, 0) / total)
      : 0;

  return {
    counts,
    total,
    done,
    active,
    escalated,
    overallProgressPercent,
    items,
    activeWorktrees,
  };
}

/**
 * Read recent traces (`traces/approved/` and `traces/raw/`) to extract recent tool usage per task.
 */
function readRecentTraces(workspacePath, maxFiles = 8) {
  if (!workspacePath) return [];
  const results = [];
  for (const sub of ['raw', 'approved']) {
    const dir = path.join(workspacePath, 'traces', sub);
    try {
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
      const files = fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => {
          const fp = path.join(dir, f);
          return { fp, mtime: fs.statSync(fp).mtimeMs };
        })
        .sort((a, b) => b.mtime - a.mtime)
        .slice(0, maxFiles);

      for (const { fp, mtime } of files) {
        try {
          const loaded = readFileSafe(workspacePath, fp);
          if (!loaded) continue;
          const data = JSON.parse(loaded.content);
          if (data && data.task_id) {
            const tools = Array.isArray(data.tool_calls)
              ? data.tool_calls
                  .map((tc) => (typeof tc === 'string' ? tc : tc?.name || tc?.tool || null))
                  .filter(Boolean)
              : [];
            results.push({
              taskId: String(data.task_id),
              outcome: String(data.outcome || sub),
              skill: data.skill || null,
              tools: [...new Set(tools)],
              mtime,
            });
          }
        } catch {
          // ignore malformed json
        }
      }
    } catch {
      // ignore
    }
  }
  return results.sort((a, b) => b.mtime - a.mtime).slice(0, maxFiles);
}

/**
 * Read optional live runtime status JSON (`ops/.orca-runtime.json` or `.orca-status.json`).
 * Allows Orca runners or external hooks to publish exact live worker/model/tool state.
 */
function readRuntimeStatusFile(workspacePath) {
  if (!workspacePath) return null;
  const candidates = [
    path.join(workspacePath, 'ops', '.orca-runtime.json'),
    path.join(workspacePath, '.orca-status.json'),
  ];
  for (const fp of candidates) {
    try {
      const loaded = readFileSafe(workspacePath, fp);
      if (!loaded) continue;
      // Ignore stale runtime snapshots older than 5 minutes
      if (Date.now() - loaded.stats.mtimeMs > 5 * 60 * 1000) continue;
      const parsed = JSON.parse(loaded.content);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // ignore
    }
  }
  return null;
}

/**
 * Extract a clean human-readable process name from a full macOS/Linux command line.
 */
function extractProcessName(argsText) {
  const raw = String(argsText || '').trim();
  if (!raw) return 'unknown';
  // macOS .app bundle: /Applications/Foo Bar.app/Contents/MacOS/Foo Bar ...
  const macAppMatch = raw.match(/\/([^/]+)\.app\/Contents\/MacOS\//);
  if (macAppMatch && macAppMatch[1]) {
    return macAppMatch[1].replace(/\s+Helper(?:\s*\([^)]+\))?$/i, '').trim() || macAppMatch[1];
  }
  // Standard Unix binary path or command token
  const firstToken = raw.split(/\s+/)[0];
  return path.basename(firstToken).replace(/^-/, '') || 'unknown';
}

/**
 * Parse `ps -axo pid=,pcpu=,rss=,args=` (or 5-column `pid pcpu rss comm args`) output
 * into lightweight process records. `rss` is in KB on macOS and Linux.
 */
function parsePsOutput(stdout) {
  const list = [];
  if (!stdout || typeof stdout !== 'string') return list;
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(\d+)\s+([0-9.]+)\s+(\d+)\s+(.+)$/);
    if (!match) continue;
    const pid = parseInt(match[1], 10);
    const cpu = parseFloat(match[2]) || 0;
    const rssKb = parseInt(match[3], 10) || 0;
    const rest = match[4].trim();
    const comm = extractProcessName(rest);
    list.push({
      pid,
      cpu: Math.round(cpu * 10) / 10,
      ramMb: Math.round((rssKb / 1024) * 10) / 10,
      comm,
      args: rest,
    });
  }
  return list;
}

/**
 * Fast, single-spawn native process snapshot on macOS/Linux (avoids heavy systeminformation.processes).
 */
function sampleProcessesNative() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      resolve([]);
      return;
    }
    execFile(
      'ps',
      ['-axo', 'pid=,pcpu=,rss=,args='],
      { timeout: 1800, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout) => {
        if (err || !stdout) {
          resolve([]);
          return;
        }
        resolve(parsePsOutput(stdout));
      }
    );
  });
}

/**
 * Classify a process line into an Orca sub-agent, local LLM runtime, or worktree tool execution.
 */
function classifyLocalAiProcess(proc, config = DEFAULT_ORCA_CONFIG) {
  if (!proc || !proc.args) return null;
  const args = String(proc.args);
  const lower = args.toLowerCase();
  const commLower = String(proc.comm || '').toLowerCase();

  // Skip Orca Agent Desktop's own Electron / Node processes and grep/ps helpers
  if (
    proc.pid === process.pid ||
    lower.includes('desktop-helper') ||
    lower.includes('strike-freedom') ||
    lower.includes('orca agent.app') ||
    lower.includes('orca agent helper') ||
    lower.includes('orca-agent.exe') ||
    commLower === 'electron' ||
    commLower === 'orca agent' ||
    commLower === 'ps' ||
    commLower === 'grep'
  ) {
    return null;
  }

  // 1. Orca CLI / Worker dispatch & verify
  if (/\borca(?:\.cli)?\b/.test(lower)) {
    const taskMatch = args.match(/\b(?:dispatch|verify)\s+([A-Za-z0-9_-]{2,40})/);
    const taskId = taskMatch ? taskMatch[1] : null;
    if (/\bdispatch\b/.test(lower)) {
      return {
        kind: 'agent',
        role: 'coder',
        id: 'orca-coder',
        name: 'orca-coder',
        model: config.coderModel,
        route: config.coderRoute,
        taskId,
        activeTools: ['delegate_local', 'task_queue'],
        status: 'working',
        pid: proc.pid,
        cpu: proc.cpu,
        ramMb: proc.ramMb,
      };
    }
    if (/\bverify\b/.test(lower)) {
      return {
        kind: 'agent',
        role: 'verifier',
        id: 'orca-verifier',
        name: 'orca-verifier',
        model: config.verifierModel,
        route: config.verifierRoute,
        taskId,
        activeTools: ['diff_summary', 'worktree_exec'],
        status: 'working',
        pid: proc.pid,
        cpu: proc.cpu,
        ramMb: proc.ramMb,
      };
    }
    if (/\btrain\b/.test(lower) || /\bdistill\b/.test(lower)) {
      const baseMatch = args.match(/--base\s+(\S+)/);
      return {
        kind: 'agent',
        role: 'specialist',
        id: 'orca-trainer',
        name: /\btrain\b/.test(lower) ? 'orca-mlx-trainer' : 'orca-distill',
        model: baseMatch ? baseMatch[1] : config.specialistModel,
        route: config.specialistRoute,
        taskId: null,
        activeTools: [/\btrain\b/.test(lower) ? 'mlx_lora' : 'trace_log'],
        status: 'working',
        pid: proc.pid,
        cpu: proc.cpu,
        ramMb: proc.ramMb,
      };
    }
    if (/\bmcp_server\b|\bmcp_http\b|\bserve\b/.test(lower)) {
      return {
        kind: 'mcp',
        role: 'mcp',
        id: 'orca-toolbox',
        name: 'orca-toolbox MCP',
        model: null,
        route: null,
        taskId: null,
        activeTools: ['mcp_server'],
        status: proc.cpu > 2 ? 'working' : 'loaded',
        pid: proc.pid,
        cpu: proc.cpu,
        ramMb: proc.ramMb,
      };
    }
  }

  // 2. Active tool command running inside an Orca `.worktrees/<task-id>` directory
  const wtMatch = args.match(/\.worktrees\/([A-Za-z0-9_-]{2,40})/);
  if (wtMatch) {
    const taskId = wtMatch[1];
    let toolLabel = 'worktree_exec';
    if (/\bunittest\b|\bpytest\b|\bnode\s+--test\b/.test(lower)) toolLabel = 'worktree_exec:test';
    else if (/\bruff\b|\beslint\b|\bflake8\b/.test(lower)) toolLabel = 'worktree_exec:lint';
    else if (/\bcompileall\b|\btsc\b/.test(lower)) toolLabel = 'worktree_exec:syntax';
    else if (/\bgit\s+diff\b/.test(lower)) toolLabel = 'diff_summary';
    return {
      kind: 'tool',
      role: 'coder',
      id: 'orca-coder',
      name: 'orca-coder',
      model: config.coderModel,
      route: config.coderRoute,
      taskId,
      activeTools: [toolLabel],
      status: 'working',
      pid: proc.pid,
      cpu: proc.cpu,
      ramMb: proc.ramMb,
    };
  }

  // 3. Local LLM inference runners (Ollama runner / MLX-LM / llama-server / LiteLLM)
  if (
    (commLower === 'ollama' && lower.includes('runner')) ||
    lower.includes('ollama runner') ||
    commLower === 'llama-server' ||
    lower.includes('llama-server')
  ) {
    const modelArg = args.match(/--model\s+(\S+)/);
    return {
      kind: 'runtime',
      role: 'inference',
      id: `runner-${proc.pid}`,
      name: 'Ollama MLX Runner',
      model: modelArg ? path.basename(modelArg[1]) : null,
      route: null,
      taskId: null,
      activeTools: ['local_inference'],
      status: proc.cpu > 3 ? 'working' : 'loaded',
      pid: proc.pid,
      cpu: proc.cpu,
      ramMb: proc.ramMb,
    };
  }

  if (lower.includes('mlx_lm.server') || lower.includes('mlx_lm.lora') || lower.includes('mlx_lm')) {
    const modelArg = args.match(/--model\s+(\S+)/);
    const isLora = lower.includes('lora');
    return {
      kind: 'runtime',
      role: isLora ? 'specialist' : 'inference',
      id: isLora ? 'orca-mlx-lora' : `mlx-${proc.pid}`,
      name: isLora ? 'MLX LoRA Trainer' : 'MLX-LM Server',
      model: modelArg ? modelArg[1] : config.specialistModel,
      route: config.specialistRoute,
      taskId: null,
      activeTools: [isLora ? 'mlx_lora' : 'local_inference'],
      status: proc.cpu > 3 ? 'working' : 'loaded',
      pid: proc.pid,
      cpu: proc.cpu,
      ramMb: proc.ramMb,
    };
  }

  if (
    (commLower === 'ollama' || /\bollama\b/.test(lower)) &&
    (lower.includes('serve') || lower.trim().endsWith('ollama'))
  ) {
    return {
      kind: 'daemon',
      role: 'daemon',
      id: 'ollama-daemon',
      name: 'Ollama Daemon',
      model: null,
      route: null,
      taskId: null,
      activeTools: [],
      status: proc.cpu > 5 ? 'working' : 'loaded',
      pid: proc.pid,
      cpu: proc.cpu,
      ramMb: proc.ramMb,
    };
  }

  if (lower.includes('litellm')) {
    return {
      kind: 'daemon',
      role: 'gateway',
      id: 'litellm-gateway',
      name: 'LiteLLM Gateway',
      model: null,
      route: null,
      taskId: null,
      activeTools: ['local_router'],
      status: proc.cpu > 5 ? 'working' : 'loaded',
      pid: proc.pid,
      cpu: proc.cpu,
      ramMb: proc.ramMb,
    };
  }

  return null;
}

/**
 * Lightweight local HTTP JSON GET with strict timeout (never blocks or throws).
 */
function fetchLocalJson(urlString, timeoutMs = 700) {
  return new Promise((resolve) => {
    let parsed;
    try {
      parsed = new URL(urlString);
    } catch {
      resolve(null);
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      resolve(null);
      return;
    }
    if (!isLoopbackHost(parsed.hostname)) {
      resolve(null);
      return;
    }
    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(
      parsed,
      { timeout: timeoutMs, headers: { Accept: 'application/json' } },
      (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          resolve(null);
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 256 * 1024) {
            req.destroy();
            resolve(null);
          }
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.on('error', () => resolve(null));
  });
}

/**
 * Match a loaded Ollama model name to an Orca role (`coder` | `verifier` | `specialist` | `inference`).
 */
function matchModelToRole(modelName, config) {
  const m = String(modelName || '').toLowerCase();
  if (!m) return 'inference';
  if (m.includes('lora') || m.includes('specialist')) {
    return 'specialist';
  }
  const coderBase = String(config.coderModel || '').toLowerCase().split(':')[0];
  const verifierBase = String(config.verifierModel || '').toLowerCase().split(':')[0];
  if (m === String(config.coderModel || '').toLowerCase() || (coderBase && m.includes(coderBase)) || m.includes('orca-coder')) {
    return 'coder';
  }
  if (m === String(config.verifierModel || '').toLowerCase() || (verifierBase && m.includes(verifierBase)) || m.includes('orca-verifier')) {
    return 'verifier';
  }
  return 'inference';
}

class OrcaMonitor {
  constructor(options = {}) {
    this.workspacePath = options.workspacePath || discoverOrcaWorkspace(options.preferredPaths || []);
    this.fetchJson = options.fetchJson || fetchLocalJson;
    this.sampleProcesses = options.sampleProcesses || sampleProcessesNative;
    this.configCache = null;
    this.configLoadedAt = 0;
    this.ollamaCache = { models: [], online: false, checkedAt: 0 };
    this.servicesCache = { mcpOnline: false, litellmOnline: false, checkedAt: 0 };
    this.lastSnapshot = null;
  }

  setWorkspacePath(newPath) {
    if (newPath && fs.existsSync(newPath)) {
      this.workspacePath = path.resolve(newPath);
      this.configCache = null;
      this.configLoadedAt = 0;
      return true;
    }
    return false;
  }

  getConfig() {
    const now = Date.now();
    if (!this.configCache || now - this.configLoadedAt > 30000) {
      this.configCache = loadWorkspaceConfig(this.workspacePath);
      this.configLoadedAt = now;
    }
    return this.configCache;
  }

  async refreshOllamaPs(config, force = false) {
    const now = Date.now();
    // Back off to 12s when Ollama is offline so normal CPU/RAM mode makes near-zero probes
    const minInterval = this.ollamaCache.online ? 3500 : 12000;
    if (!force && now - this.ollamaCache.checkedAt < minInterval) {
      return this.ollamaCache;
    }
    const base = String(config.ollamaUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const data = await this.fetchJson(`${base}/api/ps`, 650);
    if (data && Array.isArray(data.models)) {
      this.ollamaCache = {
        online: true,
        checkedAt: now,
        models: data.models.map((m) => ({
          name: String(m.name || m.model || 'unknown'),
          sizeBytes: Number(m.size || 0),
          vramBytes: Number(m.size_vram || m.size || 0),
          parameterSize: m.details?.parameter_size || null,
          quantization: m.details?.quantization_level || null,
          expiresAt: m.expires_at || null,
        })),
      };
    } else {
      this.ollamaCache = { online: false, checkedAt: now, models: [] };
    }
    return this.ollamaCache;
  }

  async refreshLocalServices(config, force = false) {
    const now = Date.now();
    const anyOnline = this.servicesCache.mcpOnline || this.servicesCache.litellmOnline;
    const minInterval = anyOnline ? 12000 : 25000;
    if (!force && now - this.servicesCache.checkedAt < minInterval) {
      return this.servicesCache;
    }
    const safeHost = isLoopbackHost(config.mcpHost) ? config.mcpHost : '127.0.0.1';
    const safePort = Number.isInteger(config.mcpPort) && config.mcpPort >= 1 && config.mcpPort <= 65535 ? config.mcpPort : 8765;
    const mcpUrl = `http://${safeHost}:${safePort}/health`;
    const litellmBase = String(config.litellmUrl || 'http://127.0.0.1:4000').replace(/\/+$/, '');
    const [mcpRes, litellmRes] = await Promise.all([
      this.fetchJson(mcpUrl, 500),
      this.fetchJson(`${litellmBase}/health/liveliness`, 500),
    ]);
    this.servicesCache = {
      mcpOnline: Boolean(mcpRes),
      litellmOnline: Boolean(litellmRes),
      checkedAt: now,
    };
    return this.servicesCache;
  }

  /**
   * Produce a unified snapshot of Orca local sub-agents, models, tools, resource usage, and tasks.
   * Accepts an optional pre-sampled `processes` list so SystemMonitor & OrcaMonitor share one `ps` call!
   */
  async sample({ processes = null, deep = true } = {}) {
    const config = this.getConfig();
    const procList = Array.isArray(processes) ? processes : await this.sampleProcesses();

    const [ollama, services] = await Promise.all([
      this.refreshOllamaPs(config, false),
      deep ? this.refreshLocalServices(config, false) : Promise.resolve(this.servicesCache),
    ]);

    const tasks = scanTaskQueue(this.workspacePath);
    const traces = deep ? readRecentTraces(this.workspacePath, 6) : [];
    const runtimeStatus = readRuntimeStatusFile(this.workspacePath);

    // 1. Classify live OS processes
    const matchedProcs = [];
    for (const proc of procList) {
      const m = classifyLocalAiProcess(proc, config);
      if (m) matchedProcs.push(m);
    }

    // 2. Build sub-agent roster starting from configured Orca roles (coder + verifier)
    const agentsByRole = new Map();
    const coderContract = config.roles.coder || DEFAULT_ROLE_CONTRACTS.coder;
    const verifierContract = config.roles.verifier || DEFAULT_ROLE_CONTRACTS.verifier;

    agentsByRole.set('coder', {
      id: coderContract.id,
      name: coderContract.name,
      role: 'coder',
      status: 'idle',
      model: config.coderModel,
      route: config.coderRoute,
      access: coderContract.access,
      cpuPercent: 0,
      ramMb: 0,
      vramGb: 0,
      activeTools: [],
      allowedTools: [...coderContract.allowedTools],
      currentTaskId: null,
      pids: [],
    });

    agentsByRole.set('verifier', {
      id: verifierContract.id,
      name: verifierContract.name,
      role: 'verifier',
      status: 'idle',
      model: config.verifierModel,
      route: config.verifierRoute,
      access: verifierContract.access,
      cpuPercent: 0,
      ramMb: 0,
      vramGb: 0,
      activeTools: [],
      allowedTools: [...verifierContract.allowedTools],
      currentTaskId: null,
      pids: [],
    });

    const extraAgents = [];
    let daemonCpu = 0;
    let daemonRamMb = 0;
    let unmatchedRunnerCpu = 0;
    let unmatchedRunnerRamMb = 0;
    const unmatchedRunners = [];

    // 3. Attribute live Ollama loaded models to Orca roles (or extra inference entries)
    for (const loaded of ollama.models) {
      const role = matchModelToRole(loaded.name, config);
      const modelGb = Math.round(((loaded.vramBytes || loaded.sizeBytes) / 1024 ** 3) * 100) / 100;
      const modelMb = Math.round((loaded.vramBytes || loaded.sizeBytes) / 1024 ** 2);

      if (agentsByRole.has(role)) {
        const ag = agentsByRole.get(role);
        ag.model = loaded.name;
        ag.vramGb = Math.max(ag.vramGb, modelGb);
        ag.ramMb = Math.max(ag.ramMb, modelMb);
        if (ag.status === 'idle') ag.status = 'loaded';
      } else {
        extraAgents.push({
          id: `model-${loaded.name}`,
          name: role === 'specialist' ? 'orca-specialist' : 'local-llm',
          role,
          status: 'loaded',
          model: loaded.name,
          route: role === 'specialist' ? config.specialistRoute : 'ollama-local',
          access: 'inference',
          cpuPercent: 0,
          ramMb: modelMb,
          vramGb: modelGb,
          activeTools: ['local_inference'],
          allowedTools: ['local_inference'],
          currentTaskId: null,
          pids: [],
        });
      }
    }

    // 4. Attribute live OS processes (CLI workers, worktree tools, runners, daemons)
    for (const mp of matchedProcs) {
      if (mp.kind === 'daemon') {
        daemonCpu += mp.cpu;
        daemonRamMb += mp.ramMb;
        continue;
      }
      if (mp.kind === 'mcp') {
        extraAgents.push({
          id: mp.id,
          name: mp.name,
          role: 'mcp',
          status: mp.status,
          model: 'orca-toolbox',
          route: `${config.mcpHost}:${config.mcpPort}`,
          access: 'toolbox',
          cpuPercent: mp.cpu,
          ramMb: mp.ramMb,
          vramGb: 0,
          activeTools: mp.activeTools,
          allowedTools: [...config.enabledTools],
          currentTaskId: null,
          pids: [mp.pid],
        });
        continue;
      }
      if (mp.kind === 'runtime' && mp.role === 'inference') {
        unmatchedRunnerCpu += mp.cpu;
        unmatchedRunnerRamMb += mp.ramMb;
        unmatchedRunners.push(mp);
        continue;
      }

      if (agentsByRole.has(mp.role)) {
        const ag = agentsByRole.get(mp.role);
        ag.status = 'working';
        ag.cpuPercent = Math.round((ag.cpuPercent + mp.cpu) * 10) / 10;
        ag.ramMb = Math.round((ag.ramMb + mp.ramMb) * 10) / 10;
        if (mp.taskId) ag.currentTaskId = mp.taskId;
        if (mp.model) ag.model = mp.model;
        for (const t of mp.activeTools) {
          if (!ag.activeTools.includes(t)) ag.activeTools.push(t);
        }
        ag.pids.push(mp.pid);
      } else {
        extraAgents.push({
          id: mp.id,
          name: mp.name,
          role: mp.role,
          status: mp.status,
          model: mp.model || config.specialistModel,
          route: mp.route || config.specialistRoute,
          access: 'worker',
          cpuPercent: mp.cpu,
          ramMb: mp.ramMb,
          vramGb: Math.round((mp.ramMb / 1024) * 100) / 100,
          activeTools: [...mp.activeTools],
          allowedTools: [...mp.activeTools],
          currentTaskId: mp.taskId,
          pids: [mp.pid],
        });
      }
    }

    // 5. Attribute live Ollama/MLX inference runner CPU/RAM to the loaded/working model agent
    if (unmatchedRunners.length > 0) {
      const target =
        Array.from(agentsByRole.values()).find((a) => a.status === 'working') ||
        Array.from(agentsByRole.values()).find((a) => a.status === 'loaded') ||
        extraAgents.find((a) => a.role === 'inference' || a.role === 'specialist');

      if (target) {
        target.cpuPercent = Math.round((target.cpuPercent + unmatchedRunnerCpu) * 10) / 10;
        target.ramMb = Math.max(target.ramMb, Math.round(unmatchedRunnerRamMb * 10) / 10);
        if (unmatchedRunnerCpu > 5) {
          target.status = 'working';
          if (!target.activeTools.includes('local_inference')) {
            target.activeTools.push('local_inference');
          }
        }
        for (const r of unmatchedRunners) target.pids.push(r.pid);
      } else {
        for (const r of unmatchedRunners) {
          extraAgents.push({
            id: r.id,
            name: r.name,
            role: 'inference',
            status: r.status,
            model: r.model || 'local-model',
            route: 'local-runner',
            access: 'inference',
            cpuPercent: r.cpu,
            ramMb: r.ramMb,
            vramGb: Math.round((r.ramMb / 1024) * 100) / 100,
            activeTools: [...r.activeTools],
            allowedTools: ['local_inference'],
            currentTaskId: null,
            pids: [r.pid],
          });
        }
      }
    }

    // 6. Correlate workspace `ops/` tasks & `.worktrees/` with sub-agents
    const inProgressTasks = tasks.items.filter((t) => t.stage === 'in-progress');
    const reviewTasks = tasks.items.filter((t) => t.stage === 'reviews');
    const escalatedTasks = tasks.items.filter((t) => t.stage === 'escalations');

    const coderAgent = agentsByRole.get('coder');
    if (inProgressTasks.length > 0) {
      if (!coderAgent.currentTaskId) coderAgent.currentTaskId = inProgressTasks[0].id;
      if (coderAgent.status === 'idle') {
        coderAgent.status = inProgressTasks[0].hasWorktree ? 'working' : 'loaded';
      }
      if (coderAgent.activeTools.length === 0) {
        coderAgent.activeTools.push(inProgressTasks[0].hasWorktree ? 'worktree_exec' : 'task_queue');
      }
    }

    const verifierAgent = agentsByRole.get('verifier');
    if (reviewTasks.length > 0) {
      if (!verifierAgent.currentTaskId) verifierAgent.currentTaskId = reviewTasks[0].id;
      if (verifierAgent.status === 'idle') verifierAgent.status = 'working';
      if (verifierAgent.activeTools.length === 0) {
        verifierAgent.activeTools.push('diff_summary');
      }
    }

    // Attach recent trace tools to matching tasks/agents
    for (const tr of traces) {
      if (tr.tools.length === 0) continue;
      if (coderAgent.currentTaskId === tr.taskId) {
        for (const t of tr.tools) {
          if (!coderAgent.activeTools.includes(t)) coderAgent.activeTools.push(t);
        }
      }
      if (verifierAgent.currentTaskId === tr.taskId) {
        for (const t of tr.tools) {
          if (!verifierAgent.activeTools.includes(t)) verifierAgent.activeTools.push(t);
        }
      }
    }

    // 7. Apply optional live runtime status overlay (if Orca runner wrote ops/.orca-runtime.json)
    if (runtimeStatus && Array.isArray(runtimeStatus.agents)) {
      for (const ra of runtimeStatus.agents) {
        if (!ra || !ra.role) continue;
        const target = agentsByRole.get(ra.role);
        if (target) {
          if (ra.status) target.status = String(ra.status);
          if (ra.model) target.model = String(ra.model);
          if (ra.task_id || ra.taskId) target.currentTaskId = String(ra.task_id || ra.taskId);
          if (Array.isArray(ra.active_tools || ra.activeTools)) {
            target.activeTools = [...new Set([...target.activeTools, ...(ra.active_tools || ra.activeTools).map(String)])];
          }
        }
      }
    }

    // If no workspace is linked AND no local AI runtime/processes are running, stay in pure normal CPU/RAM mode
    const litellmOnline = services.litellmOnline || matchedProcs.some((p) => p.id === 'litellm-gateway');
    const mcpOnline = services.mcpOnline || matchedProcs.some((p) => p.kind === 'mcp');
    const hasAiRuntime = Boolean(
      ollama.online || litellmOnline || mcpOnline || matchedProcs.length > 0 || ollama.models.length > 0
    );

    if (!this.workspacePath && !hasAiRuntime) {
      const normalSnapshot = {
        timestamp: Date.now(),
        workspacePath: null,
        workspaceName: null,
        connected: false,
        ollamaOnline: false,
        litellmOnline: false,
        mcpOnline: false,
        loadedModels: [],
        agents: [],
        summary: {
          mode: 'normal',
          workingCount: 0,
          loadedCount: 0,
          totalAgents: 0,
          loadedModelsCount: 0,
          aiCpuPercent: 0,
          aiRamMb: 0,
          aiRamGb: 0,
          unifiedMemoryGb: config.unifiedMemoryGb,
          safePeakGb: config.safePeakGb,
          maxLoadedModels: config.maxLoadedModels,
          escalatedCount: 0,
          aiProcessingActive: false,
        },
        tasks,
        enabledTools: [],
      };
      this.lastSnapshot = normalSnapshot;
      return normalSnapshot;
    }

    const agents = [...agentsByRole.values(), ...extraAgents].map((ag) => ({
      ...ag,
      ramGb: Math.round((ag.ramMb / 1024) * 100) / 100,
    }));

    const workingCount = agents.filter((a) => a.status === 'working').length;
    const loadedCount = agents.filter((a) => a.status === 'loaded' || a.status === 'working').length;
    const aiCpuPercent = Math.round(
      (agents.reduce((sum, a) => sum + (a.cpuPercent || 0), 0) + daemonCpu) * 10
    ) / 10;
    const aiRamMb = Math.round(
      agents.reduce((sum, a) => sum + (a.ramMb || 0), 0) + daemonRamMb
    );
    const aiRamGb = Math.round((aiRamMb / 1024) * 100) / 100;

    // Local AI is considered actively processing when any worker is working,
    // a model is loaded in VRAM/unified RAM, or local inference CPU >= 5%
    const aiProcessingActive =
      workingCount > 0 || ollama.models.length > 0 || aiCpuPercent >= 5;

    const mode =
      workingCount > 0 || ollama.models.length > 0 || escalatedTasks.length > 0
        ? 'active'
        : this.workspacePath || hasAiRuntime
          ? 'standby'
          : 'normal';

    const snapshot = {
      timestamp: Date.now(),
      workspacePath: this.workspacePath,
      workspaceName: this.workspacePath ? path.basename(this.workspacePath) : null,
      connected: Boolean(this.workspacePath || hasAiRuntime),
      ollamaOnline: ollama.online,
      litellmOnline,
      mcpOnline,
      loadedModels: ollama.models,
      agents,
      summary: {
        mode,
        workingCount,
        loadedCount,
        totalAgents: agents.length,
        loadedModelsCount: ollama.models.length,
        aiCpuPercent,
        aiRamMb,
        aiRamGb,
        unifiedMemoryGb: config.unifiedMemoryGb,
        safePeakGb: config.safePeakGb,
        maxLoadedModels: config.maxLoadedModels,
        escalatedCount: escalatedTasks.length,
        aiProcessingActive,
      },
      tasks,
      enabledTools: config.enabledTools,
    };

    this.lastSnapshot = snapshot;
    return snapshot;
  }
}

module.exports = {
  OrcaMonitor,
  TASK_STAGES,
  parseSimpleYaml,
  parseFrontmatter,
  isOrcaWorkspace,
  discoverOrcaWorkspace,
  loadWorkspaceConfig,
  parseTaskCard,
  scanTaskQueue,
  parsePsOutput,
  classifyLocalAiProcess,
  matchModelToRole,
};
