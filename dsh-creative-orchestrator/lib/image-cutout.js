/**
 * Pixel-Level Transparent Foreground & Subject Cutout (`creative_image_cutout_extract`).
 *
 * Extracts true RGBA transparent cutouts from local photos inside `mediaRoots`
 * (using Python Pillow when available) so `creative_image_code_reconstruct` (`klein-collage`)
 * can place 3D perspective grids, Klein-blue orbs, and spline webs BEHIND the
 * real foreground silhouette, or animate an isolated subject in 3D space.
 */

import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'
import { runProcess } from './process-supervisor.js'

export const CUTOUT_MODES = Object.freeze([
  'sky-silhouette',
  'luma-key',
  'subject-crop',
  'anime-grabcut', 'rembg-u2net',
])

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

export async function extractTransparentCutout({
  imagePath,
  outputPath = null,
  mode = 'sky-silhouette',
  lumaThreshold = 95,
  preserveWarmLights = true,
  crop = null,
  maxWidth = 1280,
  edgeFadePx = 8,
  allowedRoots = [],
  pythonPath = process.env.DSH_PYTHON_PATH || 'python3',
  returnDataUri = true,
  processRunner = runProcess,
} = {}) {
  const roots = Array.isArray(allowedRoots) ? allowedRoots.filter(Boolean) : []
  if (!roots.length) throw new Error('mediaRoots must be configured before extracting image cutouts')
  const rawIn = String(imagePath || '')
  if (!rawIn.trim() || rawIn.includes('\0')) {
    throw new TypeError('valid imagePath without null bytes is required')
  }
  const absIn = resolve(rawIn)
  const st = await lstat(absIn)
  if (st.isSymbolicLink()) throw new Error('symbolic links are not permitted for cutout images')
  const canonIn = await realpath(absIn)
  const canonRoots = await Promise.all(roots.map(r => realpath(resolve(r)).catch(() => null)))
  if (!canonRoots.some(r => r && inside(r, canonIn))) {
    throw new Error(`imagePath escapes configured mediaRoots: ${imagePath}`)
  }

  const rawOut = outputPath ? String(outputPath) : ''
  if (rawOut.includes('\0')) {
    throw new TypeError('outputPath must not contain null bytes')
  }
  const resolvedRoots = roots.map(r => resolve(r))
  const outDir = rawOut ? dirname(resolve(rawOut)) : join(dirname(canonIn), 'cutouts')
  if (!canonRoots.some(r => r && inside(r, outDir)) && !resolvedRoots.some(r => inside(r, outDir))) {
    throw new Error(`outputPath escapes configured mediaRoots: ${outputPath}`)
  }
  await mkdir(outDir, { recursive: true })
  const canonOutDir = await realpath(outDir)
  if (!canonRoots.some(r => r && inside(r, canonOutDir))) {
    throw new Error(`outputPath escapes configured mediaRoots: ${outputPath}`)
  }

  const safeMode = CUTOUT_MODES.includes(mode) ? mode : 'sky-silhouette'
  const outFile = rawOut
    ? join(canonOutDir, basename(rawOut))
    : join(canonOutDir, `${basename(canonIn).replace(/\.[^.]+$/, '')}-${safeMode}.png`)
  try {
    const existingOut = await lstat(outFile)
    if (existingOut.isSymbolicLink()) {
      throw new Error(`refusing to overwrite symbolic link: ${outFile}`)
    }
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err
  }

  const tmp = await mkdtemp(join(tmpdir(), 'dsh-cutout-'))
  try {
    const pyScript = join(tmp, 'cutout.py')
    const thresh = Math.max(20, Math.min(230, Number.isFinite(Number(lumaThreshold)) ? Number(lumaThreshold) : 95))
    const maxW = Math.max(160, Math.min(3840, Number.isFinite(Number(maxWidth)) ? Math.round(Number(maxWidth)) : 1280))
    const safeCrop = (crop && typeof crop === 'object')
      ? {
          xPct: Math.max(0, Math.min(99, Number.isFinite(Number(crop.xPct)) ? Number(crop.xPct) : 0)),
          yPct: Math.max(0, Math.min(99, Number.isFinite(Number(crop.yPct)) ? Number(crop.yPct) : 0)),
          wPct: Math.max(1, Math.min(100, Number.isFinite(Number(crop.wPct)) ? Number(crop.wPct) : 100)),
          hPct: Math.max(1, Math.min(100, Number.isFinite(Number(crop.hPct)) ? Number(crop.hPct) : 100)),
        }
      : null
    const cropJson = JSON.stringify(safeCrop)
    const fadePx = Math.max(0, Math.min(64, Number.isFinite(Number(edgeFadePx)) ? Math.trunc(Number(edgeFadePx)) : 8))

    const code = `import sys, json
from PIL import Image

in_path, out_path, mode = sys.argv[1], sys.argv[2], sys.argv[3]
thresh = float(sys.argv[4])
preserve_warm = sys.argv[5] == '1'
max_w = int(sys.argv[6])
crop = json.loads(sys.argv[7])
fade_px = int(sys.argv[8]) if len(sys.argv) > 8 else 0

def finalize_cutout_qa(im):
    w, h = im.size
    px = im.load()
    total = max(1, w * h)
    fg = 0
    semi = 0
    for yy in range(h):
        for xx in range(w):
            r, g, b, a = px[xx, yy]
            if a >= 200:
                fg += 1
            elif 12 < a < 200:
                semi += 1
                # Edge color decontamination: pull semi-transparent fringe slightly away from flat grey/white halo
                scale = max(0.7, a / 255.0)
                px[xx, yy] = (int(r * scale), int(g * scale), int(b * scale), a)
    cov = fg / float(total)
    halo = semi / float(total)
    score = 100
    if cov < 0.02 or cov > 0.98:
        score -= 55
    elif cov < 0.06 or cov > 0.92:
        score -= 18
    if halo > 0.25:
        score -= 22
    score = max(0, min(100, int(round(score))))
    verdict = 'pass' if score >= 75 else ('warning' if score >= 45 else 'fail')
    return {
        'width': w,
        'height': h,
        'coverageRatio': round(cov, 4),
        'edgeHaloRatio': round(halo, 4),
        'qualityScore': score,
        'qualityVerdict': verdict,
    }

if mode == 'rembg-u2net':
    try:
        from rembg import remove
        raw_im = Image.open(in_path).convert('RGBA')
        if raw_im.width > max_w:
            raw_im = raw_im.resize((max_w, max(1, int(raw_im.height * max_w / raw_im.width))), Image.LANCZOS)
        out_im = remove(raw_im)
        qa = finalize_cutout_qa(out_im)
        out_im.save(out_path, 'PNG')
        print(json.dumps({'ok': True, 'actualMode': 'rembg-u2net', 'degraded': False, 'degradeReason': None, **qa}))
        sys.exit(0)
    except Exception:
        mode = 'anime-grabcut'

if mode == 'anime-grabcut':
    try:
        import cv2, numpy as np
        bgr = cv2.imread(in_path)
        if bgr is not None:
            H0, W0 = bgr.shape[:2]
            if W0 > max_w:
                nh = max(1, int(H0 * max_w / float(W0)))
                bgr = cv2.resize(bgr, (max_w, nh), interpolation=cv2.INTER_AREA)
            ch, cw = bgr.shape[:2]
            gc_mask = np.full((ch, cw), cv2.GC_PR_BGD, np.uint8)
            pad = max(4, min(12, min(ch, cw) // 16))
            gc_mask[:pad, :] = cv2.GC_BGD; gc_mask[-pad:, :] = cv2.GC_BGD
            gc_mask[:, :pad] = cv2.GC_BGD; gc_mask[:, -pad:] = cv2.GC_BGD
            gc_mask[int(ch*0.10):int(ch*0.92), int(cw*0.16):int(cw*0.84)] = cv2.GC_PR_FGD
            gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
            dark_fg = (gray < 65)
            dark_fg[:pad, :] = False; dark_fg[-pad:, :] = False; dark_fg[:, :pad] = False; dark_fg[:, -pad:] = False
            gc_mask[dark_fg] = cv2.GC_FGD
            bgdModel = np.zeros((1, 65), np.float64)
            fgdModel = np.zeros((1, 65), np.float64)
            cv2.grabCut(bgr, gc_mask, None, bgdModel, fgdModel, 4, cv2.GC_INIT_WITH_MASK)
            fg = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
            cnts, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            clean = np.zeros_like(fg)
            if cnts:
                cv2.drawContours(clean, [max(cnts, key=cv2.contourArea)], -1, 255, thickness=cv2.FILLED)
            alpha = cv2.GaussianBlur(clean, (3, 3), 0)
            rgba = np.dstack([cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB), alpha])
            out = Image.fromarray(rgba, 'RGBA')
            if crop and isinstance(crop, dict):
                x0 = max(0, min(cw - 2, int(cw * float(crop.get('xPct', 0)) / 100.0)))
                y0 = max(0, min(ch - 2, int(ch * float(crop.get('yPct', 0)) / 100.0)))
                x1 = max(x0 + 2, min(cw, int(cw * (float(crop.get('xPct', 0)) + float(crop.get('wPct', 100))) / 100.0)))
                y1 = max(y0 + 2, min(ch, int(ch * (float(crop.get('yPct', 0)) + float(crop.get('hPct', 100))) / 100.0)))
                out = out.crop((x0, y0, x1, y1))
            qa = finalize_cutout_qa(out)
            out.save(out_path, 'PNG')
            fallback_from_rembg = (sys.argv[3] == 'rembg-u2net')
            print(json.dumps({
                'ok': True,
                'actualMode': 'anime-grabcut',
                'degraded': fallback_from_rembg,
                'degradeReason': 'rembg_unavailable' if fallback_from_rembg else None,
                **qa,
            }))
            sys.exit(0)
    except Exception:
        pass

img = Image.open(in_path).convert('RGBA')
if img.width > max_w:
    nh = max(1, int(img.height * max_w / float(img.width)))
    img = img.resize((max_w, nh), Image.Resampling.LANCZOS)

W, H = img.size
px = img.load()
out = Image.new('RGBA', (W, H))
opx = out.load()

for y in range(H):
    for x in range(W):
        r, g, b, a = px[x, y]
        luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
        warm_light = preserve_warm and (r > 170 and g > 135 and (r - b) > 35)
        if mode == 'sky-silhouette' and y > int(H * 0.76):
            alpha = 255
        elif warm_light:
            alpha = 255
        elif luma < thresh - 14:
            alpha = 255
        elif luma < thresh + 14:
            alpha = int(255 * (thresh + 14 - luma) / 28.0)
        else:
            alpha = 0
        if fade_px > 0:
            d_edge = min(x, y, W - 1 - x, H - 1 - y)
            if d_edge < fade_px:
                alpha = int(alpha * (d_edge / float(fade_px)))
        opx[x, y] = (r, g, b, alpha)

if crop and isinstance(crop, dict):
    x0 = max(0, min(W - 2, int(W * float(crop.get('xPct', 0)) / 100.0)))
    y0 = max(0, min(H - 2, int(H * float(crop.get('yPct', 0)) / 100.0)))
    x1 = max(x0 + 2, min(W, int(W * (float(crop.get('xPct', 0)) + float(crop.get('wPct', 100))) / 100.0)))
    y1 = max(y0 + 2, min(H, int(H * (float(crop.get('yPct', 0)) + float(crop.get('hPct', 100))) / 100.0)))
    out = out.crop((x0, y0, x1, y1))

qa = finalize_cutout_qa(out)
out.save(out_path, 'PNG')
requested_mode = sys.argv[3]
actual_fallback_mode = 'sky-silhouette' if mode == 'sky-silhouette' else 'luma-key'
is_degraded = requested_mode not in ('luma-key', 'sky-silhouette', actual_fallback_mode)
print(json.dumps({
    'ok': True,
    'actualMode': actual_fallback_mode,
    'degraded': is_degraded,
    'degradeReason': f'{requested_mode}_unavailable' if is_degraded else None,
    **qa,
}))
`
    await writeFile(pyScript, code, 'utf8')
    const res = await processRunner(
      pythonPath,
      [pyScript, canonIn, outFile, safeMode, String(thresh), preserveWarmLights ? '1' : '0', String(maxW), cropJson, String(fadePx)],
      { timeoutMs: 60000 }
    )
    const dims = JSON.parse(String(res.stdout || '{}').trim() || '{}')
    const buf = await readFile(outFile)
    const canEmbed = Boolean(returnDataUri) && buf.length <= 2 * 1024 * 1024
    const requestedMode = String(mode || 'sky-silhouette').trim()
    const reportedActualMode = String(dims.actualMode || dims.actual_mode || (requestedMode === 'luma-key' ? 'luma-key' : 'sky-silhouette')).trim()
    const explicitLuma = requestedMode === 'luma-key'
    const pythonDegraded = dims.degraded === true || dims.degraded === 'true'
    const degraded = explicitLuma ? (reportedActualMode !== 'luma-key' && pythonDegraded) : (pythonDegraded || reportedActualMode !== requestedMode)
    const degradeReason = degraded
      ? String(dims.degradeReason || dims.degrade_reason || `${requestedMode}_fallback_to_${reportedActualMode}`)
      : null
    const rawVerdict = dims.qualityVerdict || dims.quality_verdict || 'unknown'
    const qualityVerdict = degraded && rawVerdict === 'pass' ? 'degraded' : rawVerdict
    return {
      ok: true,
      mode: reportedActualMode,
      requestedMode,
      actualMode: reportedActualMode,
      degraded,
      degradeReason,
      cutoutPath: outFile,
      width: dims.width || null,
      height: dims.height || null,
      coverageRatio: dims.coverageRatio ?? null,
      edgeHaloRatio: dims.edgeHaloRatio ?? null,
      qualityScore: dims.qualityScore ?? null,
      qualityVerdict,
      bytes: buf.length,
      imageDataUri: canEmbed ? `data:image/png;base64,${buf.toString('base64')}` : null,
    }
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
