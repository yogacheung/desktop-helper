const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  OrcaMonitor,
  parseSimpleYaml,
  parseFrontmatter,
  isOrcaWorkspace,
  loadWorkspaceConfig,
  parseTaskCard,
  scanTaskQueue,
  parsePsOutput,
  classifyLocalAiProcess,
  matchModelToRole,
} = require('../src/main/orcaMonitor');
const { SystemMonitor, extractTopProcesses } = require('../src/main/systemMonitor');
const { resolveUnitReaction } = require('../src/renderer/reactiveEngine');

function createMockOrcaWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-monitor-test-'));
  for (const dir of [
    'config',
    'agents',
    'ops/backlog',
    'ops/in-progress',
    'ops/reviews',
    'ops/escalations',
    'ops/done',
    '.worktrees/T-002',
    'traces/raw',
  ]) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }

  fs.writeFileSync(
    path.join(root, 'config', 'local.yaml'),
    [
      'host: local-mac.local',
      'unified_memory_gb: 32',
      'litellm_url: http://127.0.0.1:4000',
      'ollama_url: http://127.0.0.1:11434',
      'coder_route: orca-local-coder',
      'verifier_route: orca-local-verifier',
      'coder_model: qwen3.6:35b-a3b',
      'verifier_model: gemma4:12b',
      'mcp_host: 127.0.0.1',
      'mcp_port: 8765',
    ].join('\n'),
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'config', 'models.yaml'),
    'hardware:\n  unified_memory_gb: 32\n  safe_peak_gb: 27.5\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'config', 'toolbox.default.yaml'),
    'enabled_tools:\n  - repo_map\n  - task_queue\n  - worktree_exec\n  - diff_summary\n  - delegate_local\n  - trace_log\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'agents', 'orca-coder.md'),
    [
      '---',
      'name: orca-coder',
      'model: orca-local-coder',
      'access: read-write-worktree',
      'allowed_tools:',
      '  - repo_map',
      '  - task_queue',
      '  - worktree_exec',
      '  - diff_summary',
      '---',
      '# Role Contract',
    ].join('\n'),
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'agents', 'orca-verifier.md'),
    [
      '---',
      'name: orca-verifier',
      'model: orca-local-verifier',
      'access: read-only',
      'allowed_tools:',
      '  - diff_summary',
      '  - worktree_exec',
      '  - task_queue',
      '  - trace_log',
      '---',
      '# Role Contract',
    ].join('\n'),
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'ops', 'backlog', 'T-001.md'),
    '# T-001: Add budget smoke check\n\n- **Created:** 2026-12-26T08:00:00Z\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'ops', 'in-progress', 'T-002.md'),
    [
      '# T-002: Implement telemetry cache',
      '',
      '- **Created:** 2026-12-26T08:10:00Z',
      '## Acceptance Criteria',
      '- [x] Add cache layer',
      '- [ ] Add unit tests',
      '',
      '### Update (2026-12-26T08:12:00Z — backlog -> in-progress)',
      'Claimed by local orca-coder.',
    ].join('\n'),
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'ops', 'reviews', 'T-003.md'),
    '# Review: T-003: Verify diff summary\n\nVerdict pending.\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'ops', 'done', 'T-000.md'),
    '# T-000: Bootstrap workspace\n\n- [x] Complete\n',
    'utf8'
  );

  fs.writeFileSync(
    path.join(root, 'traces', 'raw', 'T-002_20261226T081500Z.json'),
    JSON.stringify({
      task_id: 'T-002',
      outcome: 'approved',
      tool_calls: [{ name: 'repo_map' }, { name: 'worktree_exec' }],
    }),
    'utf8'
  );

  return root;
}

test('parseSimpleYaml and parseFrontmatter parse Orca config and role contracts', () => {
  const y = parseSimpleYaml('unified_memory_gb: 32\ncoder_model: "qwen3.6:35b-a3b"\nenabled_tools:\n  - repo_map\n  - task_queue\n');
  assert.equal(y.unified_memory_gb, 32);
  assert.equal(y.coder_model, 'qwen3.6:35b-a3b');
  assert.deepEqual(y.enabled_tools, ['repo_map', 'task_queue']);

  const fm = parseFrontmatter('---\nname: orca-coder\nallowed_tools:\n  - repo_map\n  - diff_summary\n---\n# Body');
  assert.equal(fm.name, 'orca-coder');
  assert.deepEqual(fm.allowed_tools, ['repo_map', 'diff_summary']);
});

test('loadWorkspaceConfig and scanTaskQueue read Orca workspace settings, agents, and task progress', () => {
  const ws = createMockOrcaWorkspace();
  try {
    assert.equal(isOrcaWorkspace(ws), true);
    const cfg = loadWorkspaceConfig(ws);
    assert.equal(cfg.unifiedMemoryGb, 32);
    assert.equal(cfg.safePeakGb, 27.5);
    assert.equal(cfg.coderModel, 'qwen3.6:35b-a3b');
    assert.equal(cfg.verifierModel, 'gemma4:12b');
    assert.deepEqual(cfg.roles.coder.allowedTools, ['repo_map', 'task_queue', 'worktree_exec', 'diff_summary']);
    assert.deepEqual(cfg.roles.verifier.allowedTools, ['diff_summary', 'worktree_exec', 'task_queue', 'trace_log']);

    const queue = scanTaskQueue(ws);
    assert.equal(queue.total, 4);
    assert.equal(queue.done, 1);
    assert.equal(queue.active, 2); // T-002 in-progress + T-003 reviews
    assert.equal(queue.counts.backlog, 1);
    assert.equal(queue.counts['in-progress'], 1);
    assert.equal(queue.counts.reviews, 1);
    assert.equal(queue.counts.done, 1);

    const t2 = queue.items.find((i) => i.id === 'T-002');
    assert.equal(t2.hasWorktree, true);
    assert.equal(t2.checklistDone, 1);
    assert.equal(t2.checklistTotal, 2);
    assert.equal(t2.progressPercent, 50); // 25 + 0.5*50
    assert.equal(t2.assignedRole, 'orca-coder');
    assert.ok(queue.overallProgressPercent > 50);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('parsePsOutput and classifyLocalAiProcess detect local Orca sub-agents, models, and tools', () => {
  const samplePs = [
    '  101  45.2  524288 python3 -m orca.cli dispatch T-002',
    '  102  12.5  204800 python3 -m unittest discover -s /repo/.worktrees/T-002/tests',
    '  103  88.4 22020096 /usr/local/bin/ollama runner --model /models/qwen3.6',
    '  104   1.2  102400 python3 -m orca.mcp_server --workspace /repo',
    '  105   0.8   90000 /Applications/Orca Agent.app/Contents/MacOS/Orca Agent',
    '  106   0.5   40000 /Applications/Orca Agent.app/Contents/Frameworks/Orca Agent Helper.app/Contents/MacOS/Orca Agent Helper',
    '  107  25.4   60336 /System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer -daemon',
  ].join('\n');

  const procs = parsePsOutput(samplePs);
  assert.equal(procs.length, 7);
  assert.equal(procs[0].pid, 101);
  assert.equal(procs[0].cpu, 45.2);
  assert.equal(procs[0].ramMb, 512);
  assert.equal(procs[4].comm, 'Orca Agent');
  assert.equal(procs[6].comm, 'WindowServer');

  const classified = procs.map((p) => classifyLocalAiProcess(p)).filter(Boolean);
  assert.equal(classified.length, 4); // Orca Agent Electron app & WindowServer excluded
  assert.equal(classified[0].id, 'orca-coder');
  assert.equal(classified[0].taskId, 'T-002');
  assert.ok(classified[0].activeTools.includes('delegate_local'));
  assert.equal(classified[1].activeTools[0], 'worktree_exec:test');
  assert.equal(classified[2].kind, 'runtime');
  assert.equal(classified[3].kind, 'mcp');
});

test('classifyLocalAiProcess detects all running AI sessions (Antigravity, Claude, Codex, Gemini, Aider, MCP, AI Gen) while ignoring UI noise', async () => {
  const mixedPs = [
    '  301   4.5  247968 /Users/dev/.gemini/bin/agy --hub --hub-port=51247 --add-dir=/work/desktop-helper',
    '  302  14.2  184320 /usr/local/bin/claude --model claude-sonnet-4-5',
    '  303   8.0  153600 /opt/homebrew/bin/codex -m o3-mini',
    '  304   1.5  122880 /opt/homebrew/bin/gemini --model gemini-2.5-pro',
    '  305   6.2  210000 python3 -m aider --model qwen3.6',
    '  306   0.6   48000 node /usr/local/lib/node_modules/@modelcontextprotocol/server-github/dist/index.js',
    '  307  82.0 8388608 ./comic2vid/bin/python cli.py generate proj --video-backend wan_i2v --steps 20',
    '  308   0.0   14864 /System/Library/PrivateFrameworks/TextInputUIMacHelper.framework/Versions/A/XPCServices/CursorUIViewService.xpc/Contents/MacOS/CursorUIViewService',
    '  309   0.5  409248 /Applications/Antigravity IDE.app/Contents/Frameworks/Antigravity IDE Helper (Renderer).app/Contents/MacOS/Antigravity IDE Helper (Renderer) --type=renderer',
    '  310   0.0     896 /Applications/Antigravity IDE.app/Contents/Frameworks/Electron Framework.framework/Helpers/chrome_crashpad_handler',
  ].join('\n');

  const procs = parsePsOutput(mixedPs);
  const monitor = new OrcaMonitor({
    workspacePath: null,
    sampleProcesses: async () => procs,
    fetchJson: async () => null,
  });
  monitor.workspacePath = null;

  const snap = await monitor.sample({ processes: procs, deep: false });
  assert.equal(snap.connected, true);
  assert.equal(snap.summary.runningSessionsCount, 7);
  assert.equal(snap.summary.workingCount, 5); // agy(4.5), claude(14.2), codex(8.0), aider(6.2), wan_i2v(82.0)

  const agy = snap.agents.find((a) => a.source === 'antigravity');
  assert.equal(agy.currentTaskId, 'desktop-helper');
  assert.equal(agy.status, 'working');

  const claude = snap.agents.find((a) => a.source === 'claude');
  assert.equal(claude.model, 'claude-sonnet-4-5');

  const codex = snap.agents.find((a) => a.source === 'codex');
  assert.equal(codex.model, 'o3-mini');

  const gemini = snap.agents.find((a) => a.source === 'gemini');
  assert.equal(gemini.model, 'gemini-2.5-pro');

  const mcp = snap.agents.find((a) => a.source === 'mcp');
  assert.equal(mcp.name, 'MCP · github');

  const aigen = snap.agents.find((a) => a.source === 'ai-gen');
  assert.equal(aigen.model, 'wan_i2v');
  assert.equal(aigen.status, 'working');
});

test('OrcaMonitor.sample correlates Ollama /api/ps, processes, traces, and tasks into unified snapshot', async () => {
  const ws = createMockOrcaWorkspace();
  try {
    const fakeProcs = parsePsOutput(
      [
        '  201  35.0  307200 python3 python3 -m orca.cli dispatch T-002',
        '  202  92.5 22548480 ollama ollama runner --model qwen3.6',
        '  203   1.4  131072 python3 litellm --config config.yaml',
      ].join('\n')
    );

    const fakeFetch = async (url) => {
      if (url.endsWith('/api/ps')) {
        return {
          models: [
            {
              name: 'qwen3.6:35b-a3b',
              size: 22 * 1024 ** 3,
              size_vram: 21.5 * 1024 ** 3,
              details: { parameter_size: '35B', quantization_level: 'Q4_K_M' },
            },
          ],
        };
      }
      if (url.endsWith('/health/liveliness')) return { status: 'ok' };
      return null;
    };

    const monitor = new OrcaMonitor({
      workspacePath: ws,
      sampleProcesses: async () => fakeProcs,
      fetchJson: fakeFetch,
    });

    const snap = await monitor.sample({ processes: fakeProcs, deep: true });
    assert.equal(snap.ollamaOnline, true);
    assert.equal(snap.litellmOnline, true);
    assert.equal(snap.summary.workingCount, 2); // orca-coder (dispatch + runner) + orca-verifier (T-003 in reviews)
    assert.equal(snap.summary.loadedModelsCount, 1);
    assert.equal(snap.summary.aiProcessingActive, true);
    assert.ok(snap.summary.aiRamGb >= 21);

    const coder = snap.agents.find((a) => a.id === 'orca-coder');
    assert.equal(coder.status, 'working');
    assert.equal(coder.model, 'qwen3.6:35b-a3b');
    assert.equal(coder.currentTaskId, 'T-002');
    assert.ok(coder.cpuPercent >= 120); // 35 + 92.5 runner
    assert.ok(coder.activeTools.includes('delegate_local'));
    assert.ok(coder.activeTools.includes('repo_map'));
    assert.ok(coder.activeTools.includes('worktree_exec'));

    const verifier = snap.agents.find((a) => a.id === 'orca-verifier');
    assert.equal(verifier.model, 'gemma4:12b');
    assert.equal(verifier.currentTaskId, 'T-003');
    assert.ok(verifier.activeTools.includes('diff_summary'));
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('SystemMonitor reuses shared process snapshot and throttles heavy polling when HUD is closed or in Eco mode', async () => {
  const monitor = new SystemMonitor();
  const sharedProcs = [
    { pid: 1, comm: 'ollama', cpu: 64.5, ramMb: 21500 },
    { pid: 2, comm: 'python3', cpu: 18.2, ramMb: 320 },
    { pid: 3, comm: 'node', cpu: 4.1, ramMb: 120 },
    { pid: 4, comm: 'idle', cpu: 0.1, ramMb: 10 },
  ];

  const top = extractTopProcesses(sharedProcs);
  assert.equal(top.length, 3);
  assert.equal(top[0].name, 'ollama');
  assert.equal(top[0].cpu, 64.5);

  const sample = await monitor.sample({ hudOpen: false, ecoMode: true, processes: sharedProcs });
  assert.equal(sample.topProcesses.length, 3);
  assert.equal(sample.topProcesses[0].name, 'ollama');
});

test('reactiveEngine responds to Orca escalations and active sub-agents cleanly', () => {
  const escReaction = resolveUnitReaction('strike_freedom', {
    cpuPercent: 20,
    memPercent: 50,
    orca: { summary: { escalatedCount: 1, workingCount: 0 } },
  });
  assert.equal(escReaction.mode, 'beam_shield');
  assert.match(escReaction.reason, /escalation/i);

  const workReaction = resolveUnitReaction('strike_freedom', {
    cpuPercent: 22,
    memPercent: 55,
    orca: {
      summary: { escalatedCount: 0, workingCount: 1 },
      agents: [{ name: 'orca-coder', status: 'working', model: 'qwen3.6:35b-a3b' }],
    },
  });
  assert.equal(workReaction.mode, 'radar_scan');
  assert.match(workReaction.quip, /qwen3\.6:35b-a3b/);
});

test('matchModelToRole maps Orca models cleanly', () => {
  const cfg = { coderModel: 'qwen3.6:35b-a3b', verifierModel: 'gemma4:12b' };
  assert.equal(matchModelToRole('qwen3.6:35b-a3b', cfg), 'coder');
  assert.equal(matchModelToRole('gemma4:12b', cfg), 'verifier');
  assert.equal(matchModelToRole('gemma4-lora-specialist', cfg), 'specialist');
  assert.equal(matchModelToRole('llama3:8b', cfg), 'inference');
});

test('OrcaMonitor stays in clean normal CPU/RAM mode when no AI agent runs or connects', async () => {
  const monitor = new OrcaMonitor({
    workspacePath: null,
    preferredPaths: [],
    sampleProcesses: async () => [
      { pid: 10, comm: 'Finder', cpu: 0.4, ramMb: 120, args: 'Finder' },
    ],
    fetchJson: async () => null,
  });
  // Force no auto-discovered workspace for isolated test
  monitor.workspacePath = null;

  const snap = await monitor.sample({ deep: true });
  assert.equal(snap.connected, false);
  assert.equal(snap.summary.mode, 'normal');
  assert.equal(snap.summary.workingCount, 0);
  assert.equal(snap.summary.loadedModelsCount, 0);
  assert.equal(snap.summary.aiProcessingActive, false);
  assert.deepEqual(snap.agents, []);
});

test('security hardening: rejects symlink escape, invalid task IDs, fake PNGs, and untrusted API URLs', () => {
  const { isTrustedApiUrl } = require('../src/main/updater');
  const { loadCustomUnits } = require('../src/main/customUnits');

  assert.equal(isTrustedApiUrl('https://api.github.com/repos/yogacheung/desktop-helper/releases/latest'), true);
  assert.equal(isTrustedApiUrl('http://api.github.com/repos/yogacheung/desktop-helper/releases/latest'), false);
  assert.equal(isTrustedApiUrl('https://evil.example.com/releases'), false);

  // Fake PNG (wrong magic bytes) must be rejected by customUnits
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gundam-sec-test-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'fake.png'), 'not a real png file at all');
    assert.equal(loadCustomUnits(tmpDir).length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Symlink escaping Orca workspace and invalid regex-like task filenames must be ignored
  const ws = createMockOrcaWorkspace();
  const outsideFile = path.join(os.tmpdir(), `orca-outside-${Date.now()}.md`);
  fs.writeFileSync(outsideFile, '# SECRET: should never be read\n', 'utf8');
  try {
    fs.symlinkSync(outsideFile, path.join(ws, 'ops', 'backlog', 'T-999.md'));
    fs.writeFileSync(path.join(ws, 'ops', 'backlog', '(a+)+.md'), '# bad regex id\n', 'utf8');
    const queue = scanTaskQueue(ws);
    assert.equal(queue.items.some((i) => i.id === 'T-999'), false);
    assert.equal(queue.items.some((i) => i.id.includes('+')), false);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    try {
      fs.unlinkSync(outsideFile);
    } catch {
      // ignore
    }
  }
});
