import type { EntryRow } from './types'
import { SEED_KEYS, seedByKey, seedModule, seedRows as loadAllSeeds } from './seed'
import type { SeedKey } from './seed'

// 本地持久化：数据放在 localStorage 里，刷新、关掉再打开都还在。
const STORAGE_KEY = 'release-verify-desk:entries'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

type SeedRows = Record<string, EntryRow[]>

function parseStored(raw: string): SeedRows | null {
  try {
    const parsed = JSON.parse(raw) as SeedRows
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeAll(data: SeedRows): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }
}

// 每次都从 localStorage 合并读取，两个窗口各自登记时不会用旧快照覆盖对方。
export function allRows(): SeedRows {
  if (typeof window === 'undefined' || !window.localStorage) return {}
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return {}
  return parseStored(raw) ?? {}
}

export function listRows(key: string): EntryRow[] {
  const rows = allRows()[key]
  return Array.isArray(rows) ? rows : []
}

export function saveRows(key: string, rows: EntryRow[]): void {
  const data = allRows()
  data[key] = rows
  writeAll(data)
}

// 跨窗口串行化：同一浏览器多个窗口同时登记同一份台账时，
// 读改写不会因为两个窗口交错而互相覆盖。
const LOCK = 'release-verify-desk:entries-lock'

export function withEntryLock<T>(task: () => T | Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(LOCK, () => Promise.resolve(task())) as Promise<T>
  }
  return Promise.resolve(task())
}

export async function loadSeed(key: string): Promise<EntryRow[]> {
  return seedByKey(key)
}

// 延期模块第一次真正打开时补入示例数据（若本机还没有该模块的记录）。
export async function ensureDeferredSeed(key: string): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return
  if (!DEFERRED_SEEDS.has(key)) return
  const data = allRows()
  if ((data[key] ?? []).length) return
  const rows = await loadSeed(key)
  if (!rows.length) return
  const current = allRows()
  if ((current[key] ?? []).length) return
  current[key] = rows
  writeAll(current)
}

export async function resetRows(key: string): Promise<EntryRow[]> {
  const rows = await loadSeed(key)
  saveRows(key, rows)
  return rows
}

export async function resetAllRows(): Promise<void> {
  writeAll(await loadAllSeeds())
}

// 可用性监控的示例数据与校验规则只在真正打开该模块时才加载，
// 发布列表等页面的脚本里不出现监控登记校验的正文。
const DEFERRED_SEEDS = new Set(['monitoring'])

// 首次打开时补入各模块的示例数据；已存在的模块不覆盖，避免多窗口互相冲掉。
export async function ensureSeed(): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return
  const stored = parseStored(window.localStorage.getItem(STORAGE_KEY) ?? '') ?? {}
  const missing = SEED_KEYS.filter(key => !Array.isArray(stored[key]) && !DEFERRED_SEEDS.has(key))
  if (!missing.length) return
  for (const key of missing) {
    const current = parseStored(window.localStorage.getItem(STORAGE_KEY) ?? '') ?? {}
    if (Array.isArray(current[key])) continue
    current[key] = await seedModule(key)
    writeAll(current)
  }
  // 延期模块只要占位为空数组，避免重复补种；打开模块时才写入示例数据。
  for (const key of SEED_KEYS) {
    if (!DEFERRED_SEEDS.has(key)) continue
    const current = parseStored(window.localStorage.getItem(STORAGE_KEY) ?? '') ?? {}
    if (Array.isArray(current[key])) continue
    current[key] = []
    writeAll(current)
  }
}

export function storageKey(): string {
  return STORAGE_KEY
}
