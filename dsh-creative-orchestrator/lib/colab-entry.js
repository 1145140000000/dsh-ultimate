export function buildColabEntryManifest(env = process.env) {
  return {
    entry: 'colab-worker-server',
    runtime: 'colab-remote-worker',
    audioCaptureEnabled: env.DSH_COLAB_AUDIO_CAPTURE !== '0',
    tokenConfigured: Boolean(String(env.DSH_COLAB_TOKEN || '').trim()),
    toolName: 'creative_colab_worker_manifest',
  }
}
