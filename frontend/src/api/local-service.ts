import { MODULE_BY_KEY, MODULE_KEYS, moduleMeta as readModuleMeta } from '@/data/modules'
import { allRows, ensureSeed, listRows, resetRows, saveRows, withEntryLock } from '@/data/local-store'
import type { ActionResult, EntryRow, ModuleMeta, OverviewResult, PageResult } from '@/data/types'
import { domainFor } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export function moduleMeta(key: string): ModuleMeta {
  return readModuleMeta(key)
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export function listEntries(key: string, filters: Record<string, string> = {}): PageResult {
  const matched = filterRows(listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

export async function createEntry(key: string, values: Record<string, string>): Promise<ActionResult> {
  const meta = moduleMeta(key)
  const missing = (await domainFor(key)).validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  return withEntryLock(() => {
    const rows = listRows(key)
    const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
    const entry: EntryRow = {
      id,
      ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
      status: meta.statuses[0],
      pending: true,
      abnormal: false,
    }
    saveRows(key, [...rows, entry])
    return { ok: true, message: `${meta.entity}已登记` }
  })
}

export async function runAction(key: string, id: number, action: string): Promise<ActionResult> {
  const meta = moduleMeta(key)
  const target = (await domainFor(key)).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  return withEntryLock(() => {
    const rows = listRows(key)
    const index = rows.findIndex((row) => Number(row.id) === id)
    if (index < 0) {
      return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
    }
    const hold = meta.hold
    if (hold && action === hold.action) {
      const link = rows[index][hold.match_field]
      if (!link || listRows(hold.source).some(row => row[hold.match_field] === link && row.status === hold.source_status)) {
        return { ok: false, message: hold.message }
      }
    }
    const lastStatus = meta.statuses[meta.statuses.length - 1]
    const updated: EntryRow = {
      ...rows[index],
      status: target,
      pending: target !== lastStatus && target !== '已确认',
      abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
    }
    const next = [...rows]
    next[index] = updated
    saveRows(key, next)
    return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
  })
}

export async function resetModule(key: string): Promise<PageResult> {
  await resetRows(key)
  return listEntries(key)
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): { filename: string; content: string } {
  const meta = moduleMeta(key)
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of filterRows(listRows(key), filters)) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return { filename: `${meta.key}.csv`, content: `﻿${lines.join('\n')}` }
}

export function downloadEntries(key: string, filters: Record<string, string> = {}): void {
  const { filename, content } = exportEntries(key, filters)
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function loadOverview(): OverviewResult {
  const rows = allRows()
  const modules = MODULE_KEYS.map((key) => {
    const meta = MODULE_BY_KEY.get(key)
    const entries = rows[key] ?? []
    return {
      name: meta?.name ?? key,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}

// ===== JSON 导出与导入 =====
export function exportAllToJSON(): string {
  return JSON.stringify(allRows(), null, 2)
}

export function downloadAllJSON(): void {
  const content = exportAllToJSON()
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'release-verify-desk-export.json'
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(a.href)
}

export type ImportResult = { ok: boolean; message: string; imported: number; skipped: number }

export function importFromJSON(jsonString: string, overwrite = false): ImportResult {
  let parsed: unknown
  try { parsed = JSON.parse(jsonString) } catch { return { ok: false, message: 'JSON 解析失败', imported: 0, skipped: 0 } }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, message: '格式异常', imported: 0, skipped: 0 }
  const data = parsed as Record<string, unknown[]>; let imported = 0; let skipped = 0
  for (const [key, entries] of Object.entries(data)) {
    if (!MODULE_KEYS.includes(key)) { skipped += (entries as unknown[]).length; continue }
    if (!Array.isArray(entries)) { skipped++; continue }
    const existing = overwrite ? [] : listRows(key); const valid: EntryRow[] = []
    for (const entry of entries) { if (entry && typeof entry === 'object' && 'id' in entry) { valid.push(entry as EntryRow); imported++ } else skipped++ }
    saveRows(key, overwrite ? valid : [...existing, ...valid])
  }
  return { ok: true, message: `导入成功${imported}条，跳过${skipped}条`, imported, skipped }
}

// ===== 批量操作 =====
export async function batchConfirm(key: string): Promise<{ processed: number; failed: number; errors: string[] }> {
  const rows = listRows(key).filter(r => r.status === '待确认'); let p = 0, f = 0; const errors: string[] = []
  for (const row of rows) { const r = await runAction(key, Number(row.id), '提交确认'); r.ok ? p++ : (f++, errors.push(`ID ${row.id}: ${r.message}`)) }
  return { processed: p, failed: f, errors }
}

export async function batchRollback(key: string): Promise<{ processed: number; failed: number; errors: string[] }> {
  const rows = listRows(key).filter(r => r.status === '已确认'); let p = 0, f = 0; const errors: string[] = []
  for (const row of rows) { const r = await runAction(key, Number(row.id), '撤回记录'); r.ok ? p++ : (f++, errors.push(`ID ${row.id}: ${r.message}`)) }
  return { processed: p, failed: f, errors }
}

export function cleanDrafts(key: string): { removed: number } {
  const r = listRows(key); saveRows(key, r.filter(row => row.status !== '草稿')); return { removed: r.filter(row => row.status === '草稿').length }
}

// ===== 跨模块综合报告 =====
export type CrossModuleReport = {
  moduleStats: { key: string; name: string; total: number; confirmed: number; pending: number; abnormal: number }[]
  totalEntries: number
  totalConfirmed: number
  totalPending: number
  totalAbnormal: number
  overallHealth: string
}

export function generateCrossModuleReport(): CrossModuleReport {
  const rows = allRows(); const ms: CrossModuleReport['moduleStats'] = []
  let te = 0, tc = 0, tp = 0, ta = 0
  for (const key of MODULE_KEYS) {
    const meta = MODULE_BY_KEY.get(key)
    const e = rows[key] ?? []; const c = e.filter(r => r.status === '已确认').length
    te += e.length; tc += c; tp += e.filter(r => r.pending).length; ta += e.filter(r => r.abnormal).length
    ms.push({ key, name: meta?.name ?? key, total: e.length, confirmed: c, pending: e.filter(r => r.pending).length, abnormal: e.filter(r => r.abnormal).length })
  }
  const ar = te > 0 ? ta / te : 0; const cr = te > 0 ? tc / te : 0
  let oh = '良好'; if (ar > 0.2) oh = '严重异常'; else if (ar > 0.1 || cr < 0.5) oh = '需关注'; else if (cr < 0.8) oh = '一般'
  return { moduleStats: ms, totalEntries: te, totalConfirmed: tc, totalPending: tp, totalAbnormal: ta, overallHealth: oh }
}

// ===== 跨模块安全关联操作：发布版本关联 =====
export async function confirmReleaseAndCheckLinks(releaseId: number): Promise<ActionResult> {
  const r = await runAction('release', releaseId, '登记发布'); if (!r.ok) return r
  const releaseRows = listRows('release'); const rel = releaseRows.find(dr => Number(dr.id) === releaseId)
  if (!rel) return { ok: true, message: '发布记录已确认' }
  const version = String(rel['发布版本'] ?? '')
  const versionRows = listRows('version')
  const related = versionRows.filter(v => (String(v['旧的版本'] ?? '') === version || String(v['新的版本'] ?? '') === version) && v.status !== '已撤回')
  return { ok: true, message: `发布记录已确认，发现${related.length}条关联版本对照记录` }
}

// ===== 全局清空（危险操作，慎用）=====
export function clearAllData(): ActionResult {
  for (const key of MODULE_KEYS) { saveRows(key, []) }
  return { ok: true, message: `所有${MODULE_KEYS.length}个模块数据已清空` }
}

// ===== 跨模块数据校验：检查重复资源路径 =====
export function findDuplicatePathsAcrossModules(): { module: string; paths: string[] }[] {
  const results: { module: string; paths: string[] }[] = []
  const pathKeys: [string, string][] = [
    ['source', '资源路径'], ['cdn', '源路径'], ['public_path', '原始路径'],
    ['fallback', '原始资源'], ['redirects', '来源路径'], ['sitemap', '入口路径'],
    ['preload', '预载资源'],
  ]
  for (const [key, field] of pathKeys) {
    if (!MODULE_BY_KEY.has(key)) continue
    const rows = listRows(key); const seen = new Map<string, number>()
    for (const r of rows) {
      const p = String(r[field] ?? '')
      if (p) { const c = (seen.get(p) || 0) + 1; seen.set(p, c) }
    }
    const paths: string[] = []
    for (const [p, c] of seen) { if (c > 1) paths.push(p) }
    if (paths.length) results.push({ module: key, paths })
  }
  return results
}

export { ensureSeed }
