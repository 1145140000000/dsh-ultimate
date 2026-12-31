/**
 * Neko assistant state snapshot (Round 77, capability direction).
 * Pure computation behind dashboard nekoPanel (Nacho Assistant mascot):
 * maps assistant activity + energy into a deterministic pose/mood plan the
 * frontend renders, instead of the panel being display-only markup.
 */
const POSES = {
  idle: { mood: 'calm', pose: 'sit', blinkIntervalMs: 4200, tailSway: 0.3 },
  thinking: { mood: 'focused', pose: 'tilt', blinkIntervalMs: 2600, tailSway: 0.6 },
  working: { mood: 'busy', pose: 'type', blinkIntervalMs: 1800, tailSway: 1 },
  done: { mood: 'happy', pose: 'wave', blinkIntervalMs: 3200, tailSway: 0.8 },
  error: { mood: 'worried', pose: 'droop', blinkIntervalMs: 5000, tailSway: 0.1 },
}

export function buildNekoSnapshot(input = {}) {
  const activity = POSES[input.activity] ? input.activity : 'idle'
  const energy = Number.isFinite(input.energy) ? Math.min(1, Math.max(0, input.energy)) : 0.7
  const base = POSES[activity]
  return {
    ok: true,
    status: activity,
    advisoryOnly: true,
    activity,
    mood: energy < 0.25 && activity === 'idle' ? 'sleepy' : base.mood,
    pose: energy < 0.25 && activity === 'idle' ? 'curl' : base.pose,
    energy,
    blinkIntervalMs: Math.round(base.blinkIntervalMs * (1.2 - 0.4 * energy)),
    tailSway: Number((base.tailSway * (0.5 + energy)).toFixed(3)),
    label: activity === 'idle' ? 'IDLE' : activity.toUpperCase(),
  }
}
