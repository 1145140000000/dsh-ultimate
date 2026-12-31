/**
 * creative_authoring 工具注册：DeepSeek 自己创作的三条链——
 * Blender 建模（声明式场景 spec→bpy→真渲染）、手绘线稿（压力笔触/
 * 排线/叶簇/瓦行）、骨骼编排（FK+预备/过冲/跟随烘焙）。
 * 素材管线（creative_asset_acquire）保留作辅助；能自己画/建的，
 * 先自己画/建。
 */
import { join } from 'node:path'
import { writeFile, mkdir } from 'node:fs/promises'
import {
  validateAuthoringSpec, buildAuthoringScript, runBlenderAuthoring,
  guofengCourtyardSpec, OBJECT_TYPES,
} from './blender-authoring.js'
import { guofengLineartScene, composeLineartScene, hatchField, leafCluster, cloudSpiral } from './hand-drawn-lineart.js'
import { magpieFlightChoreography, defineSkeleton, bakeChoreography, toBlenderPoseTracks } from './skeletal-choreography.js'

export function registerCreationToolchainTools({ makeTool, str, obj, arr, activeConfig, root }) {
  return [
    makeTool(
      'creative_authoring',
      '【自己创作工具链，DeepSeek 自己画/建/编动作，不是找素材平替】operation=blender-spec 校验声明式建模 spec（box/cylinder/roof翘檐/arch-bridge拱桥/lathe车削/tree程序化树/stairs/lantern+材质噪波凹凸+三点布光+相机关键帧+骨骼绑骨姿态轨道）；blender-script 编译确定性 bpy 脚本；blender-render 真跑 Blender headless 建模渲染（找不到二进制大声失败给安装指引，Eevee 无 EGL 时大声切 Cycles CPU，绝不函数作图冒充 3D）；blender-preset 国风庭院可改起点 spec；lineart 手绘线稿（压力笔触/排线密度/叶簇/瓦行/砖缝/水纹/祥云，SVG+密度统计）；choreography 骨骼编排烘焙（FK+预备/过冲/跟随滞后，可转 Blender poseTracks）。素材管线 creative_asset_acquire 仅作辅助。',
      {
        operation: { type: 'string', enum: ['blender-spec', 'blender-script', 'blender-render', 'blender-preset', 'lineart', 'choreography'] },
        spec: obj, outDir: str, frame: { type: 'number' }, animated: { type: 'boolean' },
        seed: { type: 'number' }, fps: { type: 'number' }, durationSec: { type: 'number' },
        skeleton: arr, tracks: arr,
      },
      ['operation'],
      async a => {
        const outDir = a.outDir || join(root, 'authoring-output')
        switch (a.operation) {
          case 'blender-preset':
            return { ok: true, objectTypes: OBJECT_TYPES, spec: guofengCourtyardSpec({ frame: a.frame ?? 30, animated: a.animated === true }) }
          case 'blender-spec':
            return validateAuthoringSpec(a.spec || {})
          case 'blender-script': {
            const built = buildAuthoringScript(a.spec || guofengCourtyardSpec({ frame: a.frame ?? 30 }),
              { outputPng: join(outDir, 'authoring-render.png'), outputBlend: join(outDir, 'authoring-scene.blend') })
            if (!built.ok) return built
            await mkdir(outDir, { recursive: true })
            const scriptPath = join(outDir, 'authoring-scene.py')
            await writeFile(scriptPath, built.script)
            return { ok: true, scriptPath, scriptLines: built.script.split('\n').length, objectCount: built.objectCount, warnings: built.warnings }
          }
          case 'blender-render':
            return runBlenderAuthoring({
              spec: a.spec || guofengCourtyardSpec({ frame: a.frame ?? 30, animated: a.animated === true }),
              outDir,
              blenderPath: activeConfig.externalRuntimePaths?.blender || process.env.BLENDER_PATH || null,
            })
          case 'lineart': {
            const scene = guofengLineartScene({ seed: a.seed ?? 31 })
            await mkdir(outDir, { recursive: true })
            const svgPath = join(outDir, 'lineart-scene.svg')
            await writeFile(svgPath, scene.svg)
            return { ok: true, svgPath, strokeCount: scene.strokeCount, totalLength: scene.totalLength, densityPer100kPx: scene.densityPer100kPx }
          }
          case 'choreography': {
            const baked = a.skeleton?.length
              ? bakeChoreography({ skeleton: defineSkeleton(a.skeleton), tracks: a.tracks || [], fps: a.fps ?? 30, durationSec: a.durationSec ?? 3 })
              : magpieFlightChoreography({ fps: a.fps ?? 30, durationSec: a.durationSec ?? 3 })
            return {
              ok: true, frameCount: baked.frameCount, fps: baked.fps,
              blenderPoseTracks: toBlenderPoseTracks(baked),
              firstFrame: baked.frames[0], lastFrame: baked.frames.at(-1),
            }
          }
          default:
            return { ok: false, error: `unknown-operation:${a.operation}` }
        }
      },
    ),
  ]
}

// 供面板/测试直接引用的原语再导出
export { hatchField, leafCluster, cloudSpiral, composeLineartScene }
