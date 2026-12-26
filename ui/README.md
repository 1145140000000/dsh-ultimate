# DSH Production Studio UI

`production-dashboard.html` is a dependency-free, responsive production dashboard with restrained liquid-glass styling and motion. It includes task progress, phase rollups, project inventory, render-job monitoring, task details, and event replay pagination.

## Host bridge contract

The page intentionally does not guess Cordis APIs. The plugin's `apply()` return value now exposes `createDashboardBridge()`, a read-only adapter implementing the four methods below. The embedding host can inject it as `window.DSHDashboardBridge` before the page loads (or dispatch `dsh-dashboard-bridge-ready` after attaching it):

```js
const plugin = /* result returned by dsh-creative-orchestrator apply() */;
window.DSHDashboardBridge = plugin.createDashboardBridge();

```

Each method may return a Promise. The bridge should return the tool's structured JSON result; `listProjects` may return an array or `{items}` / `{projects}`, and `listRenderJobs` may return an array or `{items}` / `{jobs}`. The plugin-provided bridge is read-only: it does not start Workers, approve steps, mutate projects, or trigger renders. Those actions remain in the explicit tool and approval flow.

The dashboard refreshes every 15 seconds while a bridge is present. It honors `prefers-reduced-motion`; all animations are decorative and do not carry status meaning. No external fonts, CDNs, analytics, or third-party runtime dependencies are used.
