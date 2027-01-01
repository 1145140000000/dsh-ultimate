/**
 * Shared host-surface policy for AtomStudy.
 * Guided mode exposes only the Moodreel distillation capability to the orchestrator pipeline.
 */
export function selectAtomstudyToolsForMode(tools, mode = process.env.DSH_PIPELINE_MODE || 'guided') {
  const resolved = String(mode || 'guided').trim().toLowerCase()
  if (resolved === 'studio' || resolved === 'free' || resolved === 'pro') return tools
  return tools.filter(tool => tool?.name === 'atomstudy_moodreel_distill')
}
