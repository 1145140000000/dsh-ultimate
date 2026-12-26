#!/usr/bin/env node
/**
 * DSH Ultimate Built-in Stdio MCP Server (`dsh-mcp-server.mjs`).
 *
 * Implements JSON-RPC 2.0 over stdio for AI clients (Claude, Cursor, Gemini,
 * DeepSeek Harness) to drive:
 * - Adobe After Effects ExtendScript (.jsx) & headless post-FX
 * - Blender 3D GPU Cycles / EEVEE scene composition (`bpy`)
 * - Google Colab / Remote GPU render worker setup & signed job dispatch
 */

import { createInterface } from 'node:readline'
import { AE_EDIT_TRANSITIONS, buildAeEditTimelineScript, buildAeExtendScript, buildAeHybridPostFilter, buildAeRenderCommand } from '../lib/ae-extendscript.js'
import { BLENDER_HERO_PRESETS, buildBlenderPythonScript, inspectBlenderPreviewFrame } from '../lib/blender-renderer.js'
import { buildColabSetupNotebook, buildMcpQuickConfig } from '../lib/remote-mcp-config.js'
import { createRemoteJobPacket, signRemotePacket } from '../lib/remote-worker-protocol.js'
import { runFull3dProductionWorkflow } from '../lib/full-3d-workflow.js'
import { buildScultaPipeScript } from '../lib/sculta-bridge.js'
import { buildJianyingDraftExport } from '../lib/jianying-bridge.js'
import { buildBlenderVdbVolumeSnippet, createAssetTokenRegistry } from '../lib/asset-token-gate.js'

const sessionAssetTokens = createAssetTokenRegistry({ persistPath: process.env.DSH_ASSET_TOKEN_STORE || '' })

const SERVER_INFO = {
  name: 'dsh-ae-blender-mcp',
  version: '3.0.0',
}

export const MCP_TOOLS = [
  {
    name: 'run_3d_production_workflow',
    description: 'Run the complete 7-stage 3D video production workflow: Director/Beat plan -> Asset fetch & RGBA cutout -> 3D spatial stage -> Parent-Null camera rig -> Optical post-FX -> Audit & Blender/AE/HTML exports.',
    inputSchema: {
      type: 'object',
      required: ['outputDir'],
      properties: {
        topic: { type: 'string', default: 'DSH 3D SPATIAL PRODUCTION' },
        subtitle: { type: 'string', default: 'Real Cutout -> 3D Camera Rig -> Optical Master' },
        outputDir: { type: 'string' },
        localAssetPaths: { type: 'array', items: { type: 'string' } },
        assetUrls: { type: 'array', items: { type: 'string' } },
        cutoutMode: { type: 'string', default: 'rembg-u2net' },
        style: { type: 'string', default: 'apple-obsidian' },
        rigStyle: { type: 'string', enum: ['corridor-bank', 'portal-zoom', 'orbit-hero'], default: 'corridor-bank' },
        stagingMode: { type: 'string', default: '3d-cutout-stage' },
        postFx: { type: 'string', enum: ['halation', 'cyber-rgb', 'editorial-warm', 'clean-apple'], default: 'halation' },
        width: { type: 'number', default: 1280 },
        height: { type: 'number', default: 720 },
        fps: { type: 'number', default: 30 },
        durationSec: { type: 'number', default: 6 },
        bpm: { type: 'number', default: 128 },
        importGlbPaths: { type: 'array', items: { type: 'string' } },
        pbrMaterials: { type: 'array', items: { type: 'object' } },
        hdriPath: { type: 'string' },
        worldStrength: { type: 'number', default: 1.2 },
        fStop: { type: 'number', default: 4.0 },
        volumetricFog: { type: 'boolean', default: false },
        explosionFx: { type: 'boolean', default: false },
        scultaOperations: { type: 'array', items: { type: 'string' } },
        transparentOverlayPaths: { type: 'array', items: { type: 'string' } },
        vdbVolumes: { type: 'array', items: { type: 'object' } },
        strictEntities: { type: 'array', items: { type: 'object' } },
        assetTokens: { type: 'array', items: { type: 'string' } },
        requireAssetToken: { type: 'boolean', default: true },
        allowProceduralOnly: { type: 'boolean', default: false },
      },
    },
  },
  {
    name: 'ae_generate_extendscript',
    description: 'Generate an Adobe After Effects ExtendScript (.jsx) project builder with 3D camera rig, Bezier easing, Glow/Noise post-FX, and aerender CLI command.',
    inputSchema: {
      type: 'object',
      properties: {
        compName: { type: 'string', default: 'DSH_Master_Comp' },
        width: { type: 'number', default: 1920 },
        height: { type: 'number', default: 1080 },
        fps: { type: 'number', default: 30 },
        durationSec: { type: 'number', default: 6 },
        title: { type: 'string', default: 'DSH AE + MCP' },
        subtitle: { type: 'string', default: 'Automated 3D Camera & Optical Post-FX' },
        accentColor: { type: 'string', default: '#ff2a85' },
        postFx: { type: 'string', enum: ['halation', 'cyber-rgb', 'editorial-warm', 'clean-apple'], default: 'halation' },
        footagePaths: { type: 'array', items: { type: 'string' } },
        outputPath: { type: 'string', default: 'DSH_Master_Render.mp4' },
        outputModuleTemplate: { type: 'string', default: '' },
        saveProjectPath: { type: 'string', default: '' },
      },
    },
  },
  {
    name: 'ae_edit_timeline',
    description: 'Generate an Adobe After Effects ExtendScript (.jsx) multi-clip beat-synced timeline editor with Time-Remap speed ramps, whip-pan/zoom-burst/flash-cut transitions, BPM markers, BGM sync, and Render Queue.',
    inputSchema: {
      type: 'object',
      required: ['clips'],
      properties: {
        compName: { type: 'string', default: 'DSH_Edited_Timeline' },
        clips: { type: 'array', items: { type: 'object' } },
        audioPath: { type: 'string', default: '' },
        bpm: { type: 'number', default: 128 },
        beatsPerCut: { type: 'number', default: 4 },
        transition: { type: 'string', enum: [...AE_EDIT_TRANSITIONS], default: 'whip-pan' },
        speedRamp: { type: 'string', enum: ['ae-whip', 'slow-mo-drop', 'linear'], default: 'ae-whip' },
        postFx: { type: 'string', enum: ['halation', 'cyber-rgb', 'editorial-warm', 'clean-apple'], default: 'halation' },
        width: { type: 'number', default: 1920 },
        height: { type: 'number', default: 1080 },
        fps: { type: 'number', default: 30 },
        outputPath: { type: 'string', default: 'DSH_Edited_Output.mp4' },
        outputModuleTemplate: { type: 'string', default: '' },
        saveProjectPath: { type: 'string', default: '' },
      },
    },
  },
  {
    name: 'ae_apply_post_pipeline',
    description: 'Return headless FFmpeg AE-equivalent optical post-FX filtergraph (halation, chromatic aberration, film grain, vignette) for Linux/Colab workers without Adobe AE.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: { type: 'string', enum: ['halation', 'cyber-rgb', 'editorial-warm', 'clean-apple'], default: 'halation' },
      },
    },
  },
  {
    name: 'blender_compose_scene',
    description: 'Generate a Blender Python (bpy) 3D scene script with automatic Cycles OPTIX/CUDA GPU detection, 5 presets (including cutout-stage-3d), and Compositor Fog Glow.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: { type: 'string', enum: [...BLENDER_HERO_PRESETS], default: 'chrome-orb-studio' },
        title: { type: 'string', default: 'DSH BLENDER HERO' },
        subtitle: { type: 'string', default: '' },
        cutoutImagePath: { type: 'string', default: '' },
        engine: { type: 'string', enum: ['CYCLES', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH'], default: 'CYCLES' },
        gpuDevice: { type: 'string', enum: ['AUTO', 'OPTIX', 'CUDA', 'CPU'], default: 'AUTO' },
        enableCompositor: { type: 'boolean', default: true },
        transparentBg: { type: 'boolean', default: false },
        samples: { type: 'number' },
        fastCpu: { type: 'boolean', default: false },
        width: { type: 'number', default: 1280 },
        height: { type: 'number', default: 720 },
        fps: { type: 'number', default: 30 },
        durationSec: { type: 'number', default: 4 },
        accentColor: { type: 'string', default: '#ff2a85' },
      },
    },
  },
  {
    name: 'colab_generate_setup',
    description: 'Generate AI-ready Google Colab / Remote GPU render configuration, MCP client JSON, and turnkey Colab .ipynb notebook.',
    inputSchema: {
      type: 'object',
      properties: {
        colabUrl: { type: 'string', default: 'http://127.0.0.1:8888' },
        renderWorkers: { type: 'number', default: 4 },
        includeBlender: { type: 'boolean', default: true },
        includeNotebook: { type: 'boolean', default: true },
      },
    },
  },
  {
    name: 'remote_job_create',
    description: 'Create and HMAC-SHA256 sign a remote render job packet for the Colab worker server.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'manifestHash', 'secret'],
      properties: {
        projectId: { type: 'string' },
        manifestHash: { type: 'string' },
        secret: { type: 'string' },
        renderCommand: { type: 'string' },
        assets: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'sculta_build_pipe',
    description: 'Generate a declarative Sculta pure-Rust B-rep sculta-Pipe expression and CLI command to export a watertight .glb mesh for Blender.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', default: 'dsh_hero_mesh' },
        operations: { type: 'array', items: { type: 'string' } },
        exportFormat: { type: 'string', default: 'glb' },
        outputPath: { type: 'string', default: 'dsh_hero_mesh.glb' },
      },
    },
  },
  {
    name: 'jianying_export_draft',
    description: 'Export a Jianying / CapCut draft bundle (draft_content.json + draft_meta_info.json) with transparent RGBA overlay tracks.',
    inputSchema: {
      type: 'object',
      properties: {
        draftName: { type: 'string', default: 'DSH_3D_Transparent_Master' },
        width: { type: 'number', default: 1920 },
        height: { type: 'number', default: 1080 },
        fps: { type: 'number', default: 30 },
        durationSec: { type: 'number', default: 6 },
        baseVideoPath: { type: 'string' },
        transparentOverlayPaths: { type: 'array', items: { type: 'string' } },
        subtitleText: { type: 'string' },
      },
    },
  },
  {
    name: 'ae_dispatch_remote_render',
    description: 'Sign and dispatch an ExtendScript (.jsx) or .aep render job to a running Windows/macOS dsh-ae-worker HTTP server (/ae-render).',
    inputSchema: {
      type: 'object',
      required: ['workerUrl', 'secret', 'projectId', 'manifestHash'],
      properties: {
        workerUrl: { type: 'string' },
        secret: { type: 'string' },
        projectId: { type: 'string' },
        manifestHash: { type: 'string' },
        compName: { type: 'string', default: 'DSH_Master_Comp' },
        jsx: { type: 'string' },
        aepBase64: { type: 'string' },
        requireMp4: { type: 'boolean', default: true },
      },
    },
  },
  {
    name: 'asset_token_register',
    description: 'Register a downloaded/local real asset file in the session table and issue a SHA-256 bound asset_token.',
    inputSchema: {
      type: 'object',
      required: ['assetPath', 'sourceUrl'],
      properties: {
        assetPath: { type: 'string' },
        sourceUrl: { type: 'string', description: 'Required http(s) origin URL from web search/download.' },
        kind: { type: 'string', default: 'image' },
      },
    },
  },
  {
    name: 'asset_token_verify',
    description: 'Verify an asset_token against the session downloaded table and recompute its file SHA-256.',
    inputSchema: {
      type: 'object',
      required: ['token'],
      properties: {
        token: { type: 'string' },
      },
    },
  },
  {
    name: 'blender_vdb_volume_snippet',
    description: 'Generate a Blender Cycles bpy snippet to import a real OpenVDB (.vdb) volumetric file instead of proxy fog.',
    inputSchema: {
      type: 'object',
      required: ['vdbPath'],
      properties: {
        vdbPath: { type: 'string' },
        name: { type: 'string', default: 'DSH_VDB_Volume' },
        densityScale: { type: 'number', default: 1.2 },
        emissionStrength: { type: 'number', default: 0.0 },
      },
    },
  },
    {
    name: 'blender_inspect_frame',
    description: 'Inspect a single rendered Blender frame using FFmpeg signalstats to detect flat clay/untextured models, underexposure, or blown-out highlights before full render.',
    inputSchema: {
      type: 'object',
      required: ['framePath'],
      properties: {
        framePath: { type: 'string' },
      },
    },
  },
]

export async function handleMcpRequestAsync(req) {
  if (req?.method === 'tools/call' && req?.params?.name === 'asset_token_register') {
    const payload = await sessionAssetTokens.issue({ ...(req.params.arguments || {}), requireSourceUrl: true })
    return {
      jsonrpc: '2.0',
      id: req.id ?? null,
      result: { isError: !payload.ok, content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] },
    }
  }
  if (req?.method === 'tools/call' && req?.params?.name === 'asset_token_verify') {
    const payload = await sessionAssetTokens.verify(req.params.arguments?.token)
    return {
      jsonrpc: '2.0',
      id: req.id ?? null,
      result: { isError: !payload.ok, content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] },
    }
  }
  if (req?.method === 'tools/call' && req?.params?.name === 'blender_vdb_volume_snippet') {
    const payload = buildBlenderVdbVolumeSnippet(req.params.arguments || {})
    return {
      jsonrpc: '2.0',
      id: req.id ?? null,
      result: { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] },
    }
  }
  if (req?.method === 'tools/call' && req?.params?.name === 'ae_dispatch_remote_render') {
    try {
      const a = req.params.arguments || {}
      const endpoint = String(a.workerUrl || '').replace(/\/+$/, '') + '/ae-render'
      const pkt = createRemoteJobPacket({ projectId: a.projectId, manifestHash: a.manifestHash })
      const signed = signRemotePacket(pkt, a.secret)
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          packet: signed,
          compName: a.compName || 'DSH_Master_Comp',
          jsx: a.jsx,
          aepBase64: a.aepBase64,
          requireMp4: a.requireMp4 !== false,
        }),
      })
      const data = await resp.json()
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { isError: !resp.ok || !data?.ok, content: [{ type: 'text', text: JSON.stringify({ status: resp.status, ...data }, null, 2) }] },
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] },
      }
    }
  }
  if (req?.method === 'tools/call' && req?.params?.name === 'blender_inspect_frame') {
    try {
      const payload = await inspectBlenderPreviewFrame(req.params.arguments || {})
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] },
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] },
      }
    }
  }
  if (req?.method === 'tools/call' && req?.params?.name === 'run_3d_production_workflow') {
    try {
      const args = req.params.arguments || {}
      // Hard tool-layer gate: ON by default. Pure abstract/procedural scenes must explicitly pass allowProceduralOnly: true.
      if (Array.isArray(args.strictEntities) && args.strictEntities.length > 0) {
        const fbCheck = await sessionAssetTokens.assertNoFallbackIcons(args.strictEntities, { allowFallback: false })
        if (!fbCheck.ok) {
          return {
            jsonrpc: '2.0',
            id: req.id ?? null,
            result: { isError: true, content: [{ type: 'text', text: JSON.stringify(fbCheck, null, 2) }] },
          }
        }
      }
      const allowProceduralOnly = args.allowProceduralOnly === true && args.requireAssetToken !== true
      const enforceToken = args.requireAssetToken !== false && !allowProceduralOnly
      if (enforceToken || (Array.isArray(args.assetTokens) && args.assetTokens.length > 0)) {
        const check = await sessionAssetTokens.verifyAll(args.assetTokens || [], {
          requireAtLeastOne: enforceToken,
          allowFallback: false,
        })
        if (!check.ok) {
          return {
            jsonrpc: '2.0',
            id: req.id ?? null,
            result: { isError: true, content: [{ type: 'text', text: JSON.stringify(check, null, 2) }] },
          }
        }
      }
      const payload = await runFull3dProductionWorkflow(args)
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] },
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: req.id ?? null,
        result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] },
      }
    }
  }
  return handleMcpRequest(req)
}

export function handleMcpRequest(req) {
  const id = req?.id ?? null
  const method = req?.method
  const params = req?.params || {}

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        serverInfo: SERVER_INFO,
        capabilities: { tools: {} },
      },
    }
  }
  if (method === 'notifications/initialized') {
    return null
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
  }
  if (method === 'tools/call') {
    const name = params?.name
    const args = params?.arguments || {}
    let payload
    try {
      if (name === 'ae_generate_extendscript') {
        payload = {
          ...buildAeExtendScript(args),
          aerender: buildAeRenderCommand({ compName: args.compName, outputPath: args.outputPath }),
        }
      } else if (name === 'ae_edit_timeline') {
        payload = {
          ...buildAeEditTimelineScript(args),
          aerender: buildAeRenderCommand({ compName: args.compName || 'DSH_Edited_Timeline', outputPath: args.outputPath || 'DSH_Edited_Output.mp4' }),
        }
      } else if (name === 'ae_apply_post_pipeline') {
        payload = buildAeHybridPostFilter(args)
      } else if (name === 'blender_compose_scene') {
        payload = buildBlenderPythonScript(args)
      } else if (name === 'colab_generate_setup') {
        const cfg = buildMcpQuickConfig({ colabUrl: args.colabUrl, renderWorkers: args.renderWorkers })
        payload = {
          config: cfg,
          notebook: args.includeNotebook === false ? undefined : buildColabSetupNotebook({
            colabUrl: args.colabUrl,
            renderWorkers: args.renderWorkers,
            includeBlender: args.includeBlender !== false,
          }),
        }
      } else if (name === 'remote_job_create') {
        const pkt = createRemoteJobPacket(args)
        payload = signRemotePacket(pkt, args.secret)
      } else if (name === 'sculta_build_pipe') {
        payload = buildScultaPipeScript(args)
      } else if (name === 'jianying_export_draft') {
        payload = buildJianyingDraftExport(args)
      } else {
        return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } }
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err?.message || err) }],
        },
      }
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  rl.on('line', async line => {
    const trimmed = line.trim()
    if (!trimmed) return
    try {
      const req = JSON.parse(trimmed)
      const res = await handleMcpRequestAsync(req)
      if (res) process.stdout.write(`${JSON.stringify(res)}\n`)
    } catch (err) {
      process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: String(err?.message || err) } })}\n`)
    }
  })
}
