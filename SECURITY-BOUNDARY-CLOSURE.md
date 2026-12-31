# Round 14 — End-to-End Security Boundary Closure (2026-12-30)

Proof round, not a feature round: demonstrate no production path bypasses
the authorization / transport / audit / registration gates installed in
Rounds 6–13. GPT adversarial review: `~/workspace/dsh-refs/gpt-round14-review-20261230.md`
(65.5KB, R14-01…R14-09). Acceptance tests: `tests/v400-round14-boundary-closure.test.mjs`.

## Closed this round

| ID | Finding | Closure | Evidence |
| --- | --- | --- | --- |
| R14-01 | Host proxy raw fetch (5 sites, index.js) | Guarded loopback adapter (permit + durable audit + 16MB cap + redirect refusal); upstream origin must be loopback, poisoned state = zero connections | v400 inventory scan; `host-proxy-upstream-not-loopback` |
| R14-01b | CDP discovery raw fetch (chromium-webgl-renderer, frame-capture-runner) | Guarded loopback adapter, 1MB cap, redirect error | v400 scan |
| R14-02 | Browser-side fetch classification | Structural: browser fetch only inside generated `<script>` surfaces of `lib/tools-panel.js` / `lib/webui-server.js` (same-origin + CSRF); scan fails on raw fetch anywhere else | v400 scan |
| R14-03 | asset-fetcher injection seam | `fetchImpl`/`lookupFn`/`enforceDns` parameters removed; transport always DNS-pinned internal, DNS enforcement unconditional; hostile arguments ignored | v334 updated (calls=0), v400 |
| R14-04 | Authorization impersonation | Opaque branded capability (private WeakSet, `issueAuthorization`); plain/spread/serialized objects denied `authorization-unbranded` even with a real ID; resume re-brands only after revalidation | v400 forgery tests, v391–v393 |
| R14-05 | ALS binding | Context taskId/purpose must match authorization; mismatch denies; detached work revalidates revocation/expiry at boundary | v400, v392 |
| R14-06 | Audit cross-process races | O_EXCL lockfile around initial load and append+checkpoint, tail re-read under lock, stale-lock reclaim, timeout fails closed | v400: 4 processes × 25 appends = 100 records, chain verifies, unique seq |
| R14-07 | Unknown outcomes | Intent carries operationId+phase; `classifyAuditOutcomes` pairs intent/terminal; unpaired intent = unknown, `assertRetryAllowed` denies auto-retry | v400 |
| R14-08 | Registration authority | Sink inventory test enumerates every registration call site; unclassified sink fails | v400 |
| R14-09 | Static inventory | Scan covers fetch/http/WebSocket/raw socket/global fetch/injection defaults; new unclassified site fails | v400 |
| CDP | Delegated capability | multi-ai CdpClient + MinimalCdpClient refuse non-loopback ws URLs | v400 |

## Residual risks (explicit, not hidden)

- **Test-only injection seams remain** in deepseek-web / external-providers /
  github-updater / multi-ai-webchannel / tsov-bridge: parameters default to
  guarded transport and production callers never pass them; v400 pins the
  default. Removing the parameters entirely is a test-harness refactor,
  tracked for Round 15.
- **Child-process networking**: subprocesses (ffmpeg, yt-dlp, chromium) can
  open sockets outside Node guarded transport. Node controls launch
  authorization/arguments/timeouts only; full containment needs OS sandbox.
- **Browser networking**: generated dashboard / browser automation is a
  separate networking environment; same-origin + CSRF, not Node egress permits.
- **Same-user pathname races**: fd-based checks narrow but do not isolate
  from an equally privileged local process.
- **`local_inventory_only` trust anchor**: integrity is consistency against
  the local inventory, not publisher authenticity; coordinated replacement
  of files + inventory by a privileged attacker is out of scope until a
  host-pinned/signed digest exists.
- **Host-process compromise**: arbitrary code inside the trusted host
  process defeats in-process branding by definition.

## Next milestone (GPT)

Round 15 — Production Boundary Penetration Verification: attack the closed
boundary from the real DeepSeek Harness host (registration inventory,
socket-level egress observation, hostile local-process/config tests).

## Round 15 — Production Boundary Penetration Verification (2026-12-30)

Attack round, count effects not exceptions. Review:
`~/workspace/dsh-refs/gpt-round15-review-20261230.md` (R15-01…R15-10 P0).
Evidence: `tests/v401-round15-penetration.test.mjs` (9 tests, effect
counters: host registry size, handler runs, listener hits/connections,
socket close, file existence).

Defects reproduced and repaired this round:

| ID | Defect | Repair |
| --- | --- | --- |
| R15-02 | Partial registration left earlier tools live in host | `apply()` registration all-or-nothing: any host failure or duplicate name disposes lifecycle (host disposers run), returns `registration-rolled-back`, zero registrations remain |
| R15-05 | Bound task/purpose/project dimension omitted in consuming context was treated as match | Dimension present on authorization must be present AND equal in context, else mismatch denial |
| R15-08 | Loopback-only egress followed redirect to another loopback port | `privateOnlyLoopback` is origin-pinned; cross-origin redirect denied `egress-redirect-origin-escape`, trap listener zero connections |
| R15-09 | `registerRenderer` silently overwrote builtin renderer ids | Duplicate id throws shadowing-refused; original registration intact |
| R15-10 | Poisoned config could set `webUiHost=0.0.0.0` / shell-metachar executable paths | Bind host clamped to loopback in normalize; executable paths with metacharacters/control chars fall back to defaults |

Verified without repair (effect counters zero on denial, legitimate
path still works): R15-01 integrity failure zero registrations;
R15-03 plain/spread/serialized forgery; R15-04 revoked/completed/
expired replay incl. detached timer after revocation; R15-06
draft/pending/rejected/stale approval states; R15-07 audit outage
blocks egress socket and durable-audit effect; R15-08 proxy-env
poisoning ignored, URL credentials refused, mixed public/private DNS
answers denied; R15-11 expired/wrong-scope legacy entries;
R15-14 oversized body bounded with observed socket closure.

Status honesty: registration/invocation evidence uses a mock host with
real disposer semantics — **PARTIAL**, not real-Harness CLOSED.
Real-host REG-01..06, child-process/browser network containment, and
same-user pathname races remain residuals (see Round 14 section);
local inventory remains `local_inventory_only`, not publisher
authenticity. Round 16 entry: real-host verification + reproducible
bypass repair only.

## Round 16 — real Harness REG verification (2026-12-30)

Venue: DeepSeek Harness headless profile (`~/workspace/dsh-host-test-v21`),
current tree synced into `@local` packages (orchestrator + svg-motion +
atomstudy; excluded module never mounted, count 0), DeepSeek Flash,
one minimal prompt per run. Evidence is host-observed tool surface,
not plugin self-report.

| ID | Result | Host-observed evidence |
| --- | --- | --- |
| REG-01 baseline | PASS | Plugin activated, WebUI listening on 127.0.0.1, guided surface 8 creative tools / 269 total, `creative_studio_doctor` callable |
| REG-02 direct sink | NOT REACHABLE | Real host exposes no registration sink to an external caller; covered by mock-host penetration tests (Round 15), not claimed as real-host evidence |
| REG-03 integrity failure | PASS | One inventoried file corrupted in venue copy: 0 creative tools visible, no WebUI listener; file restored after |
| REG-04 partial failure | PARTIAL | No host fault-injection hook; duplicate-instance run (REG-05) is the closest real-host rollback-adjacent evidence. Mock-host all-or-nothing rollback remains the REG-04 evidence |
| REG-05 duplicate instance | PASS | Second orchestrator instance via patch overlay: still exactly 8 creative tools, no duplicate names, no ambiguous dispatch |
| REG-06 repeated activation | PASS | Four sequential host boots (baseline/doctor/corrupt/duplicate) with no duplicate or stale registrations observed |

Reproducible defect found and pinned: first boot failed activation
because orchestrator imports `DARK_THINKING_UI_PRESETS` from sibling
`dsh-svg-motion` and the venue copy was stale — fail-closed (zero
tools) but silent total plugin loss. Venue synced to one tree version;
`tests/v402-round16-real-host.test.mjs` now pins every cross-package
named import so drift fails in tests, not on the host.

Explicit residual disposition (accepted, named, not hidden):
child-process/browser network containment (spawned ffmpeg/chromium/
blender network is OS-level, outside plugin egress guard),
`local_inventory_only` trust (no publisher signature anchor yet), and
same-user pathname races. No new framework added this round; only the
reproducible drift defect was repaired.

## Round 17 — captured callbacks / alias collision / stale invocation (2026-12-30)

GPT R17 verdict: three real bypasses, one integrity trust-model limit.
Repairs (reproducible only, no new framework):

- Raw handler exposure closed: one guarded execute factory serves host
  registration, `api.tools`, and the native dispatcher; raw handlers
  never leave the apply() closure. Public tools still run dispatch
  gate + render precheck + ALS context.
- Stale invocation: guarded execute checks `lifecycle.isDisposed()`
  first (and again after precheck), so captured public/host references
  go inert after unload or registration rollback. Compact
  describe/invoke check disposal too. Registration entry points
  (renderer/worker/adapter/secret provider) refuse after dispose.
  In-flight handlers are not forcibly cancelled; no new protected
  operation begins after disposal at guarded boundaries. Named limit.
- Alias collision: policy compilation throws on normalized
  (trim/lowercase/dash→underscore) collisions instead of silently
  overwriting the alias map; registration duplicate check is normalized.
  Blanket `creative_*` unknown-name allowance removed; sibling-delegated
  guided core tools pass only by exact name on the delegation list.
- Activation-integrity race: inventory re-verified immediately before
  the registration loop, digest must match the first verification or
  zero registration. Honest limit unchanged: ESM imports already
  executed, recheck binds inventory state at commit time and does not
  prove loaded-code identity; trust remains `local_inventory_only`
  unless host pins the digest.

Evidence: `tests/v403-round17-captured-callbacks.test.mjs` (alias
collision, exact delegation, gated public tools, dispose-inert captured
references with effect assertions, recheck-before-registration pin).
GPT review archived at dsh-refs/gpt-round17-review-20261230.md.
GPT recommendation: R17 is the final planned structural backend
security round; pivot backend to product capabilities, reopen security
only on a reproducible bypass.
