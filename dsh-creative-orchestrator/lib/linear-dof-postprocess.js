/**
 * Physical Linear-sRGB Tilt-Shift Depth-of-Field (DOF) Post-Processor.
 *
 * Adapted from `Shouzhuo03/Shouzhuo-Video-Projects` (`postprocess.py`, CC BY 4.0):
 * Converts frames from sRGB to physical linear light (`to_lin`), blends multi-scale
 * Gaussian bokeh layers across a tilt-shift focal plane, and converts back to sRGB
 * (`to_srgb`) so highlights bloom naturally without greying out.
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from './process-supervisor.js'

export async function applyLinearDofPostprocess({
  inputPatternOrDir,
  outputDir,
  focusY = 0.52,
  focusBand = 0.16,
  maxSigma = 7.5,
  tiltAngleDeg = -8.0,
  pythonPath = process.env.DSH_PYTHON_PATH || 'python3',
  processRunner = runProcess,
} = {}) {
  if (!inputPatternOrDir || !outputDir) {
    throw new TypeError('inputPatternOrDir and outputDir are required')
  }
  const tmp = await mkdtemp(join(tmpdir(), 'dsh-lindof-'))
  try {
    const scriptPath = join(tmp, 'dof.py')
    const pyCode = `import sys, os, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

in_dir = Path(sys.argv[1])
out_dir = Path(sys.argv[2])
focus_y = float(sys.argv[3])
focus_band = float(sys.argv[4])
max_sigma = float(sys.argv[5])
tilt_rad = math.radians(float(sys.argv[6]))

out_dir.mkdir(parents=True, exist_ok=True)
files = sorted([p for p in in_dir.iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg')])
if not files:
    raise RuntimeError(f'No image frames found in {in_dir}')

def to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4).astype(np.float32)

def to_srgb(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * (x ** (1.0 / 2.4)) - 0.055)

sample = Image.open(files[0]).convert('RGB')
W, H = sample.size
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
nx = (xx / max(1, W)) - 0.5
ny = (yy / max(1, H)) - focus_y
dist = np.abs(ny * math.cos(tilt_rad) + nx * math.sin(tilt_rad))
sigma_map = np.clip((dist - focus_band) / max(0.05, 0.5 - focus_band), 0.0, 1.0) * max_sigma

levels = [0.0, 1.2, 3.0, 6.0, max(6.5, max_sigma)]
pos = np.interp(sigma_map, levels, np.arange(len(levels), dtype=np.float32))
weights = [np.clip(1.0 - np.abs(pos - i), 0.0, 1.0)[..., None] for i in range(len(levels))]

for f in files:
    im = Image.open(f).convert('RGB')
    srgb = np.asarray(im, dtype=np.float32) / 255.0
    lin = to_lin(srgb)
    out = np.zeros_like(lin)
    for i, sig in enumerate(levels):
        w = weights[i]
        if not np.any(w > 0.001):
            continue
        if sig <= 0.01:
            blurred = lin
        else:
            # Blur in linear-ish domain via scaled uint16->uint8 approximation per channel
            tmp_im = Image.fromarray((np.clip(lin, 0.0, 1.0) * 255.0).astype(np.uint8))
            blurred = np.asarray(tmp_im.filter(ImageFilter.GaussianBlur(radius=sig)), dtype=np.float32) / 255.0
        out += blurred * w
    final_srgb = (np.clip(to_srgb(out), 0.0, 1.0) * 255.0).astype(np.uint8)
    Image.fromarray(final_srgb).save(out_dir / f.name)

print(f'Processed {len(files)} frames with linear-sRGB DOF')
`
    await writeFile(scriptPath, pyCode, 'utf8')
    const res = await processRunner(
      pythonPath,
      [scriptPath, String(inputPatternOrDir), String(outputDir), String(focusY), String(focusBand), String(maxSigma), String(tiltAngleDeg)],
      { timeoutMs: 120000 },
    )
    return { ok: true, outputDir, stdout: String(res.stdout || '').trim() }
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
