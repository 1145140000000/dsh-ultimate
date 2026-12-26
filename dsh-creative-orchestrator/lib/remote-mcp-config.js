/**
 * Quick Configuration & Colab Notebook Generator for AE + MCP, Blender + MCP,
 * and Remote Colab High-Quality Video Rendering.
 */

export function buildMcpQuickConfig({
  aeHost = '127.0.0.1',
  aePort = 8765,
  blenderBin = 'blender',
  blenderMcpPort = 9876,
  colabUrl = 'http://127.0.0.1:8888',
  renderWorkers = 4,
  dshRoot = '.',
} = {}) {
  const workers = Math.max(1, Math.min(16, Number(renderWorkers) || 4))
  return {
    schemaVersion: 2,
    mcpServers: {
      'after-effects-mcp': {
        command: 'node',
        args: [`${dshRoot}/dsh-creative-orchestrator/bin/dsh-mcp-server.mjs`],
        env: {
          AE_MCP_HOST: String(aeHost),
          AE_MCP_PORT: String(aePort),
          AE_RENDER_MODE: 'extendscript-or-aerender-with-ffmpeg-fallback',
          DSH_COLAB_WORKER_URL: String(colabUrl),
        },
        note: 'Built-in DSH stdio MCP server: generates AE ExtendScript (.jsx), aerender CLI, Blender GPU bpy, and Colab remote jobs.',
      },
      'blender-mcp': {
        command: 'uvx',
        args: ['blender-mcp'],
        env: {
          BLENDER_BIN: String(blenderBin),
          BLENDER_HOST: '127.0.0.1',
          BLENDER_PORT: String(blenderMcpPort),
          BLENDER_CYCLES_DEVICE: 'OPTIX,CUDA,CPU',
          DSH_BLENDER_HEADLESS_FALLBACK: '1',
        },
        note: 'Connects to live Blender MCP socket (port 9876) or falls back to headless blender -b -P via dsh-ae-blender-mcp.',
      },
    },
    remoteColab: {
      endpoint: String(colabUrl),
      renderWorkers: workers,
      setupScript: 'scripts/setup-remote-render.sh',
      workerServer: 'scripts/colab-worker-server.mjs',
      strategy: 'Whole-film remote outsource: ship self-contained HTML/Three/Blender project to Colab, render all frames + x264 slow crf17 on remote worker, pull single verified MP4.',
      chromiumPathHint: 'chrome-linux64/chrome',
      preFlightCommand: 'colab sessions',
      workloadPolicy: {
        blenderCycles: 'Use Colab T4/L4/A100 GPU (OPTIX/CUDA) with Blender Compositor Fog Glow.',
        rembgCutout: 'Use onnxruntime-gpu on Colab GPU for foreground RGBA subject extraction before 3D staging.',
        canvas2dAndHtml: `Use ${workers} CPU workers + x264 slow crf17 (never split frames across local/remote due to font parity).`,
      },
    },
  }
}

export function buildColabSetupNotebook({
  repoUrl = '',
  colabUrl = 'http://127.0.0.1:8888',
  renderWorkers = 4,
  workerPort = 8888,
  includeBlender = true,
} = {}) {
  const cloneCmd = repoUrl
    ? `!git clone ${repoUrl} dsh-ultimate && %cd dsh-ultimate`
    : '# Upload or mount your DSH-Ultimate-3.0.0 workspace into /content/dsh-ultimate\n%cd /content/dsh-ultimate'

  const cells = [
    {
      cell_type: 'markdown',
      metadata: {},
      source: [
        '# DSH Ultimate 3.0.0 — Colab Remote GPU Render & MCP Worker\n',
        '\n',
        'Auto-configures FFmpeg, Noto CJK fonts, Node.js 20+, Playwright `chrome-linux64/chrome`, ',
        includeBlender ? 'Blender 4.2 LTS (Cycles CUDA/OPTIX), ' : '',
        'and starts the HMAC-authenticated `colab-worker-server.mjs`.\n',
      ],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        '# 1. Check GPU & CPU resources\n',
        '!nvidia-smi || echo "No GPU attached (Canvas2D/x264 CPU mode still supported)"\n',
        '!nproc\n',
      ],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        '# 2. Enter DSH workspace\n',
        `${cloneCmd}\n`,
      ],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        `# 3. Bootstrap dependencies${includeBlender ? ' + Blender LTS' : ''}\n`,
        `!bash scripts/setup-remote-render.sh${includeBlender ? ' --with-blender' : ''}\n`,
      ],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        '# 4. Start DSH Remote Render Worker Server (set DSH_WORKER_SECRET >= 16 chars)\n',
        'import os, secrets\n',
        'os.environ.setdefault("DSH_WORKER_SECRET", secrets.token_hex(24))\n',
        `os.environ.setdefault("DSH_WORKER_PORT", "${Number(workerPort) || 8888}")\n`,
        `os.environ.setdefault("DSH_RENDER_WORKERS", "${Math.max(1, Number(renderWorkers) || 4)}")\n`,
        'print("DSH_WORKER_SECRET:", os.environ["DSH_WORKER_SECRET"])\n',
        `print("Local/Tunnel target:", "${colabUrl}")\n`,
        '!node scripts/colab-worker-server.mjs\n',
      ],
    },
  ]

  return {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
      language_info: { name: 'python', version: '3.10.0' },
      accelerator: 'GPU',
    },
    cells,
  }
}
