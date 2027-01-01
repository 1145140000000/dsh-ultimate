import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  MASTER_COMPONENT_TEMPLATES,
  SCENE_COMPONENT_TEMPLATES,
  listMasterComponentTemplates,
  listSceneComponentTemplates,
  resolveTemplateAndVariant,
  buildComponentSceneHtml,
} from '../lib/remotion-style-components.js'
import {
  loadStudioConfig,
  getStudioStoreDiagnostics,
  getStudioConfigPath,
} from '../lib/studio-config-store.js'

// Baseline regenerated 2027-01-01 (GPT r34 approved): chat-drama runtime rewritten for social/AI chat variants
// (handwritten-plan requirement), +15,733 B shared; ChatDrama groups +15,581 B (camScale replace delta 152 B).
const BASELINE_HASHES = {
  "Hypercut2DStage::kinetic-hero": {
    "bytes": 95216,
    "sha256": "32eefb303c0c510811ab273f93421e18a00632de5695419ac26bf7636358a9c1"
  },
  "Hypercut2DStage::split-grid": {
    "bytes": 95264,
    "sha256": "521d8d526b4a65ca008c5237d85ffc7b08fdd9928fe8767e15702e8b4a227711"
  },
  "Hypercut2DStage::marquee-wall": {
    "bytes": 95217,
    "sha256": "5a573348062138d70c28ada6058a80de780d3d9a8cdf2f33512fcd16fc99ab3b"
  },
  "Hypercut2DStage::beat-badge": {
    "bytes": 95223,
    "sha256": "b1fe1bd08daaea26580350b7ba605ba92afbe5b6cac5860f251ad02be37f8a03"
  },
  "Hypercut2DStage::bw-impact-flash": {
    "bytes": 95219,
    "sha256": "b254d4f3e669fe5256a00f63ae15500cab66048bb4def924c06022e0d5eb7ca6"
  },
  "Hypercut2DStage::liquid-gooey": {
    "bytes": 95216,
    "sha256": "506b423bf8529c2ed9572368727196af5d1d43750e97afbb95b0859b26cded87"
  },
  "Hypercut2DStage::echo-trail": {
    "bytes": 95210,
    "sha256": "24e821155869b458116814d086d41005346d64955a48c76de8ce648565955879"
  },
  "Hypercut2DStage::pixel-smear": {
    "bytes": 95212,
    "sha256": "a3ccf97495942dcf216f3cd4d9d9dac898de3f937bd35e3906c38e4a70bca19a"
  },
  "Hypercut2DStage::crt-vhs": {
    "bytes": 95202,
    "sha256": "8e00b05c50502b0325d75114c250fd3e663f86aadd86306033e88600c3b3fec8"
  },
  "Hypercut2DStage::alpha-stencil": {
    "bytes": 95218,
    "sha256": "c9d088b3b6180c553ac0013051d673479db59bfc8097dc2949586ee97e794f9d"
  },
  "Hypercut2DStage::material-wipe": {
    "bytes": 95219,
    "sha256": "739d042370c9b921bf2604801920cbdba6c20e060544b4485281d50eb807d250"
  },
  "Hypercut2DStage::magazine-rip": {
    "bytes": 95216,
    "sha256": "3ad28c5f7e990db061b41fb505f55ba679538764a0808697bea78b208e31da9d"
  },
  "Hypercut2DStage::vibe-collage": {
    "bytes": 95217,
    "sha256": "0037f95ee4693bbd4ae6d6df564886724ded241475135b65037c695f8da12289"
  },
  "Hypercut2DStage::tokyo-fisheye": {
    "bytes": 95219,
    "sha256": "38a81994279e32a3a29ffba0031318b21c1ef9590281dbc92165d2822b9c707d"
  },
  "Hypercut2DStage::ascii-telemetry": {
    "bytes": 95228,
    "sha256": "221eb4d52f2471f2f58fddc5e3794abfb8792baeadabe501a9b5116bc628f6bb"
  },
  "Staggered3DStage::orbital-rings": {
    "bytes": 95244,
    "sha256": "9c60f0fda1ed6201cfe3b09d8f1dc2d3170d40a48217bcf88a5c8f5402878e10"
  },
  "Staggered3DStage::liquid-glass": {
    "bytes": 95239,
    "sha256": "63ce16067fa2f74fb54c45a35bd4877d369e165cf3fb7a1608f06ebda59d497f"
  },
  "Staggered3DStage::text-cylinder": {
    "bytes": 95245,
    "sha256": "9096739ec3ac642054b6d4b3a552de2170a7c68911841f2df5768a8ad6009664"
  },
  "Staggered3DStage::venetian-fold": {
    "bytes": 95240,
    "sha256": "39be65ddc89d44f6641deb15f4d6acf06fabe3db70ad85251b496c0781d8d3a3"
  },
  "Staggered3DStage::particle-dissolve": {
    "bytes": 95252,
    "sha256": "e7e0af85e1d0c37c4b4c38189b7bb58c07380b4ef8c8f619f01f8dae1221c2ad"
  },
  "Staggered3DStage::prism-caustics": {
    "bytes": 95246,
    "sha256": "85fc5d2398f9a4be615b283f7840c5a5b25c4f2649a98f6ea96c92c9ea6efce2"
  },
  "Staggered3DStage::calligraphy-voxel": {
    "bytes": 95252,
    "sha256": "30c73c7b0eff4650a3b7a688ccfd371840c95f3ea5d0795fa8fe2a53c04f3ecb"
  },
  "EditorialCardStage::bento-spotlight": {
    "bytes": 95298,
    "sha256": "f564927db4404207ca48b8734d67f182224f5d4080978835fd44806016606405"
  },
  "EditorialCardStage::horizon-grid": {
    "bytes": 95234,
    "sha256": "0d99175341a1c54579e3a21280ae86f14009ba14b7b457908e7004defe4597c0"
  },
  "ChatDramaStage::gemini": {
    "bytes": 95281,
    "sha256": "ad59ebdfeebad490e72f3929d1bc683c6690218a17155be48dfd2dc80529f487"
  },
  "ChatDramaStage::wechat": {
    "bytes": 95281,
    "sha256": "fe6ffee1f25e616cbaf7f3e84dff031bc0d1ea9928eaeeabf4b5bd6a5ed04ef4"
  },
  "ChatDramaStage::qq": {
    "bytes": 95269,
    "sha256": "feca39955f01a24a1675d04c80e655a6f170b9bd64b09ededae05497df651e10"
  },
  "ChatDramaStage::chatgpt": {
    "bytes": 95284,
    "sha256": "fc78d269d422551b052bbb9a5970ab83326acd1d7c260d74f1feb28f7d41fd32"
  },
  "ChatDramaStage::discord": {
    "bytes": 95284,
    "sha256": "76abebbf8cdc0229b0a88a5cd14daa920b5fa471e50cec77c326d28d8d59573c"
  },
  "ChatDramaStage::imessage": {
    "bytes": 95287,
    "sha256": "15974ca08229b2e15f4ad1be68ab22d543065eef3a9166e96160463d9e49d51b"
  },
  "ChatDramaStage::grok": {
    "bytes": 95275,
    "sha256": "93f8f607f9ec7a1c7b27a55e144f34321ab879a50f73c0858ee5672b8058edee"
  },
  "ChatDramaStage::claude": {
    "bytes": 95281,
    "sha256": "5a092cb04633bc8267b50c068992d9e41e37815bcba4f087d8e7ac5b36618272"
  },
  "ChatDramaStage::desktop-screenstory": {
    "bytes": 95324,
    "sha256": "f55a300036eb939b34f9158b143186b64ef59402df6b029f82d51a867d789d6d"
  },
  "KineticTitleHero::default": {
    "bytes": 95216,
    "sha256": "32eefb303c0c510811ab273f93421e18a00632de5695419ac26bf7636358a9c1"
  },
  "ThreeDOrbitalStage::default": {
    "bytes": 95244,
    "sha256": "9c60f0fda1ed6201cfe3b09d8f1dc2d3170d40a48217bcf88a5c8f5402878e10"
  },
  "SplitGridShowcase::default": {
    "bytes": 95264,
    "sha256": "521d8d526b4a65ca008c5237d85ffc7b08fdd9928fe8767e15702e8b4a227711"
  },
  "BentoGridSpotlight::default": {
    "bytes": 95298,
    "sha256": "f564927db4404207ca48b8734d67f182224f5d4080978835fd44806016606405"
  },
  "LiquidGlassHero::default": {
    "bytes": 95239,
    "sha256": "63ce16067fa2f74fb54c45a35bd4877d369e165cf3fb7a1608f06ebda59d497f"
  },
  "MarqueeTickerWall::default": {
    "bytes": 95217,
    "sha256": "5a573348062138d70c28ada6058a80de780d3d9a8cdf2f33512fcd16fc99ab3b"
  },
  "BeatProgressBadge::default": {
    "bytes": 95223,
    "sha256": "b1fe1bd08daaea26580350b7ba605ba92afbe5b6cac5860f251ad02be37f8a03"
  },
  "BwImpactFlash::default": {
    "bytes": 95219,
    "sha256": "b254d4f3e669fe5256a00f63ae15500cab66048bb4def924c06022e0d5eb7ca6"
  },
  "ChatDramaStage::default": {
    "bytes": 95281,
    "sha256": "ad59ebdfeebad490e72f3929d1bc683c6690218a17155be48dfd2dc80529f487"
  },
  "LiquidGooeyMorph::default": {
    "bytes": 95216,
    "sha256": "506b423bf8529c2ed9572368727196af5d1d43750e97afbb95b0859b26cded87"
  },
  "EchoTrailStack::default": {
    "bytes": 95210,
    "sha256": "24e821155869b458116814d086d41005346d64955a48c76de8ce648565955879"
  },
  "PixelSortSmear::default": {
    "bytes": 95212,
    "sha256": "a3ccf97495942dcf216f3cd4d9d9dac898de3f937bd35e3906c38e4a70bca19a"
  },
  "CrtVhsGlitch::default": {
    "bytes": 95202,
    "sha256": "8e00b05c50502b0325d75114c250fd3e663f86aadd86306033e88600c3b3fec8"
  },
  "KineticTextCylinder::default": {
    "bytes": 95245,
    "sha256": "9096739ec3ac642054b6d4b3a552de2170a7c68911841f2df5768a8ad6009664"
  },
  "Venetian3DFold::default": {
    "bytes": 95240,
    "sha256": "39be65ddc89d44f6641deb15f4d6acf06fabe3db70ad85251b496c0781d8d3a3"
  },
  "ParticleDissolve3D::default": {
    "bytes": 95252,
    "sha256": "e7e0af85e1d0c37c4b4c38189b7bb58c07380b4ef8c8f619f01f8dae1221c2ad"
  },
  "PrismCausticsSweep::default": {
    "bytes": 95246,
    "sha256": "85fc5d2398f9a4be615b283f7840c5a5b25c4f2649a98f6ea96c92c9ea6efce2"
  },
  "CalligraphyVoxelMv::default": {
    "bytes": 95252,
    "sha256": "30c73c7b0eff4650a3b7a688ccfd371840c95f3ea5d0795fa8fe2a53c04f3ecb"
  },
  "HorizonCrosshairGrid::default": {
    "bytes": 95234,
    "sha256": "0d99175341a1c54579e3a21280ae86f14009ba14b7b457908e7004defe4597c0"
  },
  "AlphaTextStencil::default": {
    "bytes": 95218,
    "sha256": "c9d088b3b6180c553ac0013051d673479db59bfc8097dc2949586ee97e794f9d"
  },
  "MaterialSplitWipe::default": {
    "bytes": 95219,
    "sha256": "739d042370c9b921bf2604801920cbdba6c20e060544b4485281d50eb807d250"
  },
  "MagazineRippedCd::default": {
    "bytes": 95216,
    "sha256": "3ad28c5f7e990db061b41fb505f55ba679538764a0808697bea78b208e31da9d"
  },
  "VibeMotionCollage::default": {
    "bytes": 95217,
    "sha256": "0037f95ee4693bbd4ae6d6df564886724ded241475135b65037c695f8da12289"
  },
  "TokyoCutoutStreet::default": {
    "bytes": 95219,
    "sha256": "38a81994279e32a3a29ffba0031318b21c1ef9590281dbc92165d2822b9c707d"
  },
  "AsciiTelemetryBreakout::default": {
    "bytes": 95228,
    "sha256": "221eb4d52f2471f2f58fddc5e3794abfb8792baeadabe501a9b5116bc628f6bb"
  },
  "DesktopScreenstory::default": {
    "bytes": 95324,
    "sha256": "f55a300036eb939b34f9158b143186b64ef59402df6b029f82d51a867d789d6d"
  }
}

test('Round 7: modularized remotion-style-components exports remain intact', () => {
  assert.equal(listMasterComponentTemplates().length, 4)
  assert.equal(Object.keys(MASTER_COMPONENT_TEMPLATES).length, 4)
  assert.equal(listSceneComponentTemplates().length, 26)
  assert.equal(Object.keys(SCENE_COMPONENT_TEMPLATES).length, 26)
  const resolved = resolveTemplateAndVariant('ChatDramaStage', 'grok')
  assert.equal(resolved.masterId, 'ChatDramaStage')
  assert.equal(resolved.variant, 'grok')
})

test('Round 7: all 59 template/variant combos remain byte-identical after modularization', () => {
  const entries = Object.entries(BASELINE_HASHES)
  assert.equal(entries.length, 59)
  for (const [key, expected] of entries) {
    const [templateId, variant] = key.split('::')
    const html = buildComponentSceneHtml({
      templateId,
      variant: variant === 'default' ? null : variant,
      props: { title: 'DSH Parity Test', subtitle: 'Round 7 Byte Check' },
      width: 1280,
      height: 720,
      durationSec: 4,
    })
    const bytes = Buffer.byteLength(html)
    const sha256 = createHash('sha256').update(html).digest('hex')
    assert.equal(bytes, expected.bytes, `byte length mismatch for ${key}`)
    assert.equal(sha256, expected.sha256, `sha256 mismatch for ${key}`)
  }
})

test('Round 7: studio-config-store records corrupt JSON errors instead of swallowing silently', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r7-store-'))
  try {
    const cfgPath = getStudioConfigPath(dir)
    writeFileSync(cfgPath, '{invalid-json', 'utf8')
    const cfg = loadStudioConfig(dir)
    assert.ok(cfg && typeof cfg === 'object')
    const diag = getStudioStoreDiagnostics()
    assert.ok(diag.lastError, 'expected lastError to be recorded on corrupt JSON')
    assert.equal(diag.lastError.op, 'loadStudioConfig:config')
    assert.equal(existsSync(cfgPath), true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
