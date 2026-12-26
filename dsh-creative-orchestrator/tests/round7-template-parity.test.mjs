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

const BASELINE_HASHES = {
  "Hypercut2DStage::kinetic-hero": {
    "bytes": 79483,
    "sha256": "aeea11f253e254b7d8033fb22cb345304034ba476f10b0472b81117ec6d26676"
  },
  "Hypercut2DStage::split-grid": {
    "bytes": 79531,
    "sha256": "a7999fec3af1de23a5e25288aa8f176852f2618aa3608f9513cf44ff90f9e989"
  },
  "Hypercut2DStage::marquee-wall": {
    "bytes": 79484,
    "sha256": "57a7b8e6a39b7c73ea5eb251ac62d61d1aba77ad2d31fd21568f1cfb31599424"
  },
  "Hypercut2DStage::beat-badge": {
    "bytes": 79490,
    "sha256": "a5b1c4cc32b535a13cd42e1846b8979ca68d5def289cc0f3e77f5f37a6879bc5"
  },
  "Hypercut2DStage::bw-impact-flash": {
    "bytes": 79486,
    "sha256": "e1f844421518525a837f8e1eea9b18860eb81c1509ef72260e4ba806a7fd4172"
  },
  "Hypercut2DStage::liquid-gooey": {
    "bytes": 79483,
    "sha256": "b7c8a0aec3a7f8ccb9220f3b507b5600ec770c96bcd543cf295a10a21ded49db"
  },
  "Hypercut2DStage::echo-trail": {
    "bytes": 79477,
    "sha256": "af8869af98f93beb372d0aaa38678ffb82bbb09ae76622891cac40a05ef51277"
  },
  "Hypercut2DStage::pixel-smear": {
    "bytes": 79479,
    "sha256": "5fcb24d180417b0d7adeb451b9c52eca4661f35bdefd1dca4f6c51fba634976a"
  },
  "Hypercut2DStage::crt-vhs": {
    "bytes": 79469,
    "sha256": "cec5b616fe140ca02fef4bd32d246ad693c822f88f86effe91648f6ed8215948"
  },
  "Hypercut2DStage::alpha-stencil": {
    "bytes": 79485,
    "sha256": "5de479853bf83a0e128b12a317b20435b27e23dba9263c50dd1ca9c19afac93b"
  },
  "Hypercut2DStage::material-wipe": {
    "bytes": 79486,
    "sha256": "0d32acdcb1606f10f401be8697503c5f2d7d21fbe52c94f36efe39a1c321b9d2"
  },
  "Hypercut2DStage::magazine-rip": {
    "bytes": 79483,
    "sha256": "9db3e9a49a2227099a2bd0c7fb1a166429cac76bc3ebe640039cc0576818563c"
  },
  "Hypercut2DStage::vibe-collage": {
    "bytes": 79484,
    "sha256": "b433a80dc2e7a15a0d4e85e6c9471eb8bdaaa4f1290d736707a6f410715eeac6"
  },
  "Hypercut2DStage::tokyo-fisheye": {
    "bytes": 79486,
    "sha256": "c751b87093da51d4b4be9df8141663c9ca334a27694e14bde19bdff256026b65"
  },
  "Hypercut2DStage::ascii-telemetry": {
    "bytes": 79495,
    "sha256": "6cd6cdb4b24684489c5f390958e49a5bb6e2a81d72b5137c42de9ad6a86bbd6b"
  },
  "Staggered3DStage::orbital-rings": {
    "bytes": 79511,
    "sha256": "118c9babce1bcb88f218c9ce7daf8a6276dc3a64aea56c22baf6a75fdf888598"
  },
  "Staggered3DStage::liquid-glass": {
    "bytes": 79506,
    "sha256": "358197021c4529b1bcbbe41acdb070759b58aefd33649ade4a7ce2d01f39353c"
  },
  "Staggered3DStage::text-cylinder": {
    "bytes": 79512,
    "sha256": "52230e97e1cd780c67909041324a988076b28b823bedbe3a1503b1627fbfc64d"
  },
  "Staggered3DStage::venetian-fold": {
    "bytes": 79507,
    "sha256": "482e52a5c6a1936f0d4dd7fca5d5e4830d45c79801a8fed6be56132b61b727fb"
  },
  "Staggered3DStage::particle-dissolve": {
    "bytes": 79519,
    "sha256": "90ed83f5e7f436c70e35092b0f239b7019770860eadef211c556136c84e5418d"
  },
  "Staggered3DStage::prism-caustics": {
    "bytes": 79513,
    "sha256": "b29cfd7d41e9dd08d1f40d0da05caba076bfcb63a4dbda250c091837a8305b33"
  },
  "Staggered3DStage::calligraphy-voxel": {
    "bytes": 79519,
    "sha256": "b86114d605e8d62344328bad4b55c33641b5f833ab134741cfc669357c113c7d"
  },
  "EditorialCardStage::bento-spotlight": {
    "bytes": 79565,
    "sha256": "99c831588103bbeb12cf783f5197f0143299199c0144f719033765301c5042df"
  },
  "EditorialCardStage::horizon-grid": {
    "bytes": 79501,
    "sha256": "bd887abfcebede9bd5faf616d49f1ea55ca77532f4fd4047150b3cd033926c4c"
  },
  "ChatDramaStage::gemini": {
    "bytes": 79700,
    "sha256": "6c7053fa2238da1e08f88e10140f6e91f47d16b22dc8a19b21391db9af584653"
  },
  "ChatDramaStage::wechat": {
    "bytes": 79700,
    "sha256": "59662a50d97afd53aa7c0298a3ac1337e963b110ef395b1c084d014b13481fd4"
  },
  "ChatDramaStage::qq": {
    "bytes": 79688,
    "sha256": "ff0b8bd58b3d4205e12c194867bef31d25397722f9fe13ab153c8d3bc586a6ce"
  },
  "ChatDramaStage::chatgpt": {
    "bytes": 79703,
    "sha256": "db3f38b8dc9c44eaed38115df27d289d80e0faf3f82cc757c6158ed19030534a"
  },
  "ChatDramaStage::discord": {
    "bytes": 79703,
    "sha256": "f419b0bf2475d4a078dbde7ec320ef35b626befd974734aa2bd88e5dd58c972b"
  },
  "ChatDramaStage::imessage": {
    "bytes": 79706,
    "sha256": "0b50691e51133acd8e3e18fbf325c179a9d67cad2e50781485a3f9e123f00660"
  },
  "ChatDramaStage::grok": {
    "bytes": 79694,
    "sha256": "6130c9c6e59dae6dc7f933732ccbaa86e11a0acddc115f6aebeed77bec11948d"
  },
  "ChatDramaStage::claude": {
    "bytes": 79700,
    "sha256": "ed756921d26e94b9abdd19e8607a05c8a852a0ad1c271b1ee5b15ba7c0503667"
  },
  "ChatDramaStage::desktop-screenstory": {
    "bytes": 79743,
    "sha256": "bfb30d32ee2b29d88739ac0f031c2ed7fcf18f355c4d4634cf52eb8e3d79f61f"
  },
  "KineticTitleHero::default": {
    "bytes": 79483,
    "sha256": "aeea11f253e254b7d8033fb22cb345304034ba476f10b0472b81117ec6d26676"
  },
  "ThreeDOrbitalStage::default": {
    "bytes": 79511,
    "sha256": "118c9babce1bcb88f218c9ce7daf8a6276dc3a64aea56c22baf6a75fdf888598"
  },
  "SplitGridShowcase::default": {
    "bytes": 79531,
    "sha256": "a7999fec3af1de23a5e25288aa8f176852f2618aa3608f9513cf44ff90f9e989"
  },
  "BentoGridSpotlight::default": {
    "bytes": 79565,
    "sha256": "99c831588103bbeb12cf783f5197f0143299199c0144f719033765301c5042df"
  },
  "LiquidGlassHero::default": {
    "bytes": 79506,
    "sha256": "358197021c4529b1bcbbe41acdb070759b58aefd33649ade4a7ce2d01f39353c"
  },
  "MarqueeTickerWall::default": {
    "bytes": 79484,
    "sha256": "57a7b8e6a39b7c73ea5eb251ac62d61d1aba77ad2d31fd21568f1cfb31599424"
  },
  "BeatProgressBadge::default": {
    "bytes": 79490,
    "sha256": "a5b1c4cc32b535a13cd42e1846b8979ca68d5def289cc0f3e77f5f37a6879bc5"
  },
  "BwImpactFlash::default": {
    "bytes": 79486,
    "sha256": "e1f844421518525a837f8e1eea9b18860eb81c1509ef72260e4ba806a7fd4172"
  },
  "ChatDramaStage::default": {
    "bytes": 79700,
    "sha256": "6c7053fa2238da1e08f88e10140f6e91f47d16b22dc8a19b21391db9af584653"
  },
  "LiquidGooeyMorph::default": {
    "bytes": 79483,
    "sha256": "b7c8a0aec3a7f8ccb9220f3b507b5600ec770c96bcd543cf295a10a21ded49db"
  },
  "EchoTrailStack::default": {
    "bytes": 79477,
    "sha256": "af8869af98f93beb372d0aaa38678ffb82bbb09ae76622891cac40a05ef51277"
  },
  "PixelSortSmear::default": {
    "bytes": 79479,
    "sha256": "5fcb24d180417b0d7adeb451b9c52eca4661f35bdefd1dca4f6c51fba634976a"
  },
  "CrtVhsGlitch::default": {
    "bytes": 79469,
    "sha256": "cec5b616fe140ca02fef4bd32d246ad693c822f88f86effe91648f6ed8215948"
  },
  "KineticTextCylinder::default": {
    "bytes": 79512,
    "sha256": "52230e97e1cd780c67909041324a988076b28b823bedbe3a1503b1627fbfc64d"
  },
  "Venetian3DFold::default": {
    "bytes": 79507,
    "sha256": "482e52a5c6a1936f0d4dd7fca5d5e4830d45c79801a8fed6be56132b61b727fb"
  },
  "ParticleDissolve3D::default": {
    "bytes": 79519,
    "sha256": "90ed83f5e7f436c70e35092b0f239b7019770860eadef211c556136c84e5418d"
  },
  "PrismCausticsSweep::default": {
    "bytes": 79513,
    "sha256": "b29cfd7d41e9dd08d1f40d0da05caba076bfcb63a4dbda250c091837a8305b33"
  },
  "CalligraphyVoxelMv::default": {
    "bytes": 79519,
    "sha256": "b86114d605e8d62344328bad4b55c33641b5f833ab134741cfc669357c113c7d"
  },
  "HorizonCrosshairGrid::default": {
    "bytes": 79501,
    "sha256": "bd887abfcebede9bd5faf616d49f1ea55ca77532f4fd4047150b3cd033926c4c"
  },
  "AlphaTextStencil::default": {
    "bytes": 79485,
    "sha256": "5de479853bf83a0e128b12a317b20435b27e23dba9263c50dd1ca9c19afac93b"
  },
  "MaterialSplitWipe::default": {
    "bytes": 79486,
    "sha256": "0d32acdcb1606f10f401be8697503c5f2d7d21fbe52c94f36efe39a1c321b9d2"
  },
  "MagazineRippedCd::default": {
    "bytes": 79483,
    "sha256": "9db3e9a49a2227099a2bd0c7fb1a166429cac76bc3ebe640039cc0576818563c"
  },
  "VibeMotionCollage::default": {
    "bytes": 79484,
    "sha256": "b433a80dc2e7a15a0d4e85e6c9471eb8bdaaa4f1290d736707a6f410715eeac6"
  },
  "TokyoCutoutStreet::default": {
    "bytes": 79486,
    "sha256": "c751b87093da51d4b4be9df8141663c9ca334a27694e14bde19bdff256026b65"
  },
  "AsciiTelemetryBreakout::default": {
    "bytes": 79495,
    "sha256": "6cd6cdb4b24684489c5f390958e49a5bb6e2a81d72b5137c42de9ad6a86bbd6b"
  },
  "DesktopScreenstory::default": {
    "bytes": 79743,
    "sha256": "bfb30d32ee2b29d88739ac0f031c2ed7fcf18f355c4d4634cf52eb8e3d79f61f"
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
