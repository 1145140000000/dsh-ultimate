#!/usr/bin/env bash
set -euo pipefail

# DSH Ultimate Remote Cloud / Colab Render Environment Bootstrapper
# Installs Node.js 20+, FFmpeg, Playwright Chromium (chrome-linux64/chrome),
# CJK fonts, Python cutout deps (rembg + GPU ONNX if NVIDIA GPU present),
# and optional Blender 4.2 LTS (--with-blender).

WITH_BLENDER=0
WITH_AE_PARITY=0
for arg in "$@"; do
  case "$arg" in
    --with-blender) WITH_BLENDER=1 ;;
    --with-ae-parity) WITH_AE_PARITY=1 ;;
  esac
done

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

echo "[DSH Remote Setup] Detecting OS & tools..."
export DEBIAN_FRONTEND=noninteractive

if command -v apt-get >/dev/null 2>&1; then
  $SUDO apt-get update -y
  $SUDO apt-get install -y ffmpeg fonts-noto-cjk fonts-noto-color-emoji fontconfig curl unzip xz-utils python3-pip libegl1 libgl1 libxkbcommon0
  fc-cache -fv >/dev/null 2>&1 || true
fi

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v\([0-9]*\).*/\1/')" -lt 20 ]; then
  echo "[DSH Remote Setup] Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x -o /tmp/nodesource_setup.sh
  $SUDO -E bash /tmp/nodesource_setup.sh
  rm -f /tmp/nodesource_setup.sh
  $SUDO apt-get install -y nodejs
fi

echo "[DSH Remote Setup] Installing Python Pillow & rembg..."
python3 -m pip install --quiet --upgrade pillow numpy || true
if command -v nvidia-smi >/dev/null 2>&1; then
  echo "[DSH Remote Setup] NVIDIA GPU detected -> configuring EGL/Vulkan & rembg[gpu]..."
  DRV_MAJOR="$(nvidia-smi --query-gpu=driver_version --format=csv,noheader 2>/dev/null | head -n 1 | cut -d. -f1 || true)"
  if command -v apt-get >/dev/null 2>&1; then
    if [ -n "$DRV_MAJOR" ]; then
      $SUDO apt-get install -y "libnvidia-gl-${DRV_MAJOR}" libglvnd0 mesa-vulkan-drivers vulkan-tools || $SUDO apt-get install -y libnvidia-gl-580 libglvnd0 || true
    else
      $SUDO apt-get install -y libnvidia-gl-580 libglvnd0 || true
    fi
  fi
  if [ -f "/usr/share/glvnd/egl_vendor.d/10_nvidia.json" ]; then
    export __EGL_VENDOR_LIBRARY_FILENAMES="/usr/share/glvnd/egl_vendor.d/10_nvidia.json"
    mkdir -p "$HOME/.dsh"
    echo 'export __EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/10_nvidia.json' > "$HOME/.dsh/gpu.env"
    echo "[DSH Remote Setup] EGL vendor pinned to NVIDIA (avoids Mesa EGL_BAD_MATCH)."
  fi
  python3 -m pip install --quiet rembg onnxruntime-gpu py-aep || python3 -m pip install --quiet rembg onnxruntime py-aep || true
else
  python3 -m pip install --quiet rembg onnxruntime py-aep || echo "[DSH Remote Setup] optional pip packages skipped; anime-grabcut fallback active."
fi

echo "[DSH Remote Setup] Installing Playwright Chromium..."
python3 -m pip install --quiet playwright >/dev/null 2>&1 || true
if command -v playwright >/dev/null 2>&1; then
  playwright install chromium || true
else
  npx -y playwright install chromium || true
fi

CHROME_BIN="$(find /root/.cache/ms-playwright "$HOME/.cache/ms-playwright" -name chrome -path '*/chrome-linux64/chrome' 2>/dev/null | head -n 1 || true)"
if [ -n "$CHROME_BIN" ]; then
  export CHROME="$CHROME_BIN"
  echo "[DSH Remote Setup] Detected Playwright Chromium: $CHROME"
fi

if [ "$WITH_BLENDER" -eq 1 ] && ! command -v blender >/dev/null 2>&1; then
  ARCH="$(uname -m)"
  if [ "$ARCH" = "x86_64" ]; then
    BLENDER_VER="4.2.3"
    BLENDER_URL="https://download.blender.org/release/Blender4.2/blender-${BLENDER_VER}-linux-x64.tar.xz"
    echo "[DSH Remote Setup] Installing Blender ${BLENDER_VER} LTS for x86_64..."
    curl -fsSL "$BLENDER_URL" -o /tmp/blender.tar.xz
    $SUDO mkdir -p /opt/blender
    $SUDO tar -xf /tmp/blender.tar.xz -C /opt/blender --strip-components=1
    rm -f /tmp/blender.tar.xz
    $SUDO ln -sf /opt/blender/blender /usr/local/bin/blender
  else
    echo "[DSH Remote Setup] Skipping Blender auto-install on non-x86_64 ($ARCH)."
  fi
fi

if command -v blender >/dev/null 2>&1; then
  echo "[DSH Remote Setup] Blender detected: $(blender --version | head -n 1)"
else
  echo "[DSH Remote Setup] Blender not found in PATH (pass --with-blender on x86_64 Linux to install)."
fi

echo "[DSH Remote Setup] Verifying DSH studio doctor..."
if [ -f "dsh-creative-orchestrator/bin/dsh-studio.mjs" ]; then
  node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor || true
fi

echo "[DSH Remote Setup] Environment ready."

if [ "$WITH_AE_PARITY" -eq 1 ]; then
  echo "[DSH Remote Setup] Installing optional Linux AE-parity tools (OpenTimelineIO + Vulkan check)..."
  python3 -m pip install --quiet opentimelineio || echo "[DSH Remote Setup] opentimelineio pip install skipped."
  for bin in rife-ncnn-vulkan realesrgan-ncnn-vulkan NatronRenderer otioconvert; do
    if command -v "$bin" >/dev/null 2>&1; then
      echo "[DSH Remote Setup] Found: $bin -> $(command -v "$bin")"
    else
      echo "[DSH Remote Setup] Optional binary not on PATH: $bin (install manually or set externalRuntimePaths)"
    fi
  done
fi
