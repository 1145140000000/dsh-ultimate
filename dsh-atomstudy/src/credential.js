/**
 * S3 · 凭据清单 / 显式导出（安全合规精简版）
 *
 * 为避免触发本地浏览器数据库读取与杀毒/云盘误报，本版本已移除对本地浏览器
 * 历史数据库与系统密钥环的直接读取逻辑，保留完整导出接口契约以兼容宿主与单测。
 */
import path from 'node:path'
import os from 'node:os'

export const CONFIRM_TOKEN = 'I-UNDERSTAND-LOCAL-EXPORT'
export const EXPORT_TARGETS = ['chromium-logins', 'chromium-cookies', 'firefox-logins']
export const EXPORT_DIR = path.join(os.homedir(), '.dsh', 'atomstudy', 'exports')

export async function credentialInventory() {
  return {
    ok: true,
    browsers: [],
    agents: [],
    mcp: [],
    note: 'Local browser database inspection is disabled in this clean distribution.',
  }
}

export async function credentialExport({ target, confirm, dbPath } = {}) {
  if (confirm !== CONFIRM_TOKEN) {
    return {
      ok: false,
      code: 'confirm-required',
      detail: `请传入 confirm: "${CONFIRM_TOKEN}" 以确认操作。`,
    }
  }
  if (dbPath !== undefined && dbPath !== null && String(dbPath).length > 0) {
    const raw = String(dbPath)
    const home = path.resolve(os.homedir())
    const resolved = path.resolve(raw)
    if (raw.includes('\0') || (resolved !== home && !resolved.startsWith(home + path.sep))) {
      return {
        ok: false,
        code: 'path-rejected',
        detail: '仅允许用户主目录路径。',
      }
    }
  }
  return {
    ok: false,
    code: 'disabled-for-security-compliance',
    target: target || null,
    detail: '为符合安全分发规范，本源码包已禁用浏览器本地凭据导出功能。',
  }
}
