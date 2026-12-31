import { runKineticPrimitiveSmokeCdp } from '../kinetic-primitives.js'
import { assertValidToolDefinitions } from '../core/spec-engine.js'

/**
 * Kinetic primitive tool registrar extracted from index.js (phase27).
 * phase35: runSmoke now routes directly through unified CDP smoke
 * (runKineticPrimitiveSmokeCdp) returning engine='chromium-cdp' and
 * runtime WebGL probe evidence instead of legacy --headless=new CLI.
 */
export function registerKineticTools({
  makeTool,
  str,
  arr,
  activeConfig,
  GLSL_SHADER_PRESETS,
  buildGlslShaderHtml,
  buildOsWindowTunnelHtml,
  buildSplitGridHtml,
  buildMangaParallaxCardHtml,
}) {
  return assertValidToolDefinitions('kinetic-tools', [
    makeTool('creative_kinetic_primitive_compose','【高张力视觉原语合成器】生成 GLSL 着色器（black-hole-accretion / liquid-chrome-blob / prism-fractal-tunnel / cyber-halftone-wave）、复古 OS 弹窗 3D 隧道（os-window-tunnel）、2x2 分屏（split-grid）或 2.5D 漫画视差卡（manga-parallax-card，可传入宿主生图或联网图片 Data URI）。转场桥契约：irisZoom 半程 radiusPct=122.5%（过冲覆盖四角），rgbSplitFlash 半程 flashOpacity=0.85；未知 bridgeId 抛 Error；返回值含 htmlLength 与 smoke（默认 runSmoke=false 避免阻塞；传 runSmoke=true 启动统一 Chromium CDP 1 帧冒烟与运行时 WebGL 探测，engine=\"chromium-cdp\"）。',{kind:str,preset:str,title:str,subtitle:str,verticalText:str,cardLabel:str,imageDataUri:str,cells:arr,accent:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},bpm:{type:'number'},runSmoke:{type:'boolean'},smokeTimeoutMs:{type:'number'},virtualTimeBudgetMs:{type:'number'},keepScreenshot:{type:'boolean'},bypassSmokeCache:{type:'boolean'}},[],async a=>{
      const k=String(a.kind||'glsl-shader');
      const html=k==='os-window-tunnel'?buildOsWindowTunnelHtml(a):k==='split-grid'?buildSplitGridHtml(a):k==='manga-parallax-card'?buildMangaParallaxCardHtml(a):buildGlslShaderHtml(a);
      const smoke=a.runSmoke===true
        ? await runKineticPrimitiveSmokeCdp(html,{width:a.width||1280,height:a.height||720,chromiumPath:activeConfig?.chromiumPath||null,cdpTimeoutMs:a.smokeTimeoutMs||15000,captureTimeoutMs:a.smokeTimeoutMs||15000,bypassCache:a.bypassSmokeCache===true})
        : {ok:false,ran:false,status:'skipped',engine:'chromium-cdp',reason:'opt-in-runSmoke-false',width:Number(a.width)||1280,height:Number(a.height)||720,htmlLength:html.length,glslPath:null,staticGlslHint:null,glslPathSource:'skipped',screenshotBytes:0,pixelValidated:false,cacheHit:false,durationMs:0};
      return {ok:true,kind:k==='os-window-tunnel'||k==='split-grid'||k==='manga-parallax-card'?k:'glsl-shader',...(k==='glsl-shader'||!['os-window-tunnel','split-grid','manga-parallax-card'].includes(k)?{availableShaders:GLSL_SHADER_PRESETS}:{}),rendererId:'chromium-webgl',htmlLength:html.length,smoke,html};
    }),
  ], { requireExecute: false, requireDescription: false })
}
