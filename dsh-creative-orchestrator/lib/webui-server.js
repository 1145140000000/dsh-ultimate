/**
 * HW44 (20270102-ae114) Unified Dual-Entry Forwarder
 * Thin ESM re-export forwarding directly to ../../lib/webui-server.js.
 * Guarantees single source of truth for BUILD_TAG, MOUNT_ORDER, and root backend/ + ui/
 * even when dsh-creative-orchestrator/ has no backend/ subdirectory.
 */
export * from '../../lib/webui-server.js';
