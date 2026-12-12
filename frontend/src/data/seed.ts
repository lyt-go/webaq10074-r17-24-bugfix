import type { EntryRow } from './types'

// 示例数据按模块拆分为独立文件，只有某个模块第一次真正需要初始数据时
// 才加载对应的一份；发布列表等常规操作不会把其他模块（如可用性监控）的
// 示例数据带进当前页面的脚本。
export const SEED_KEYS = [
  'release', 'source', 'integrity', 'cdn', 'public_path', 'fallback', 'preload',
  'header', 'compression', 'redirects', 'robot', 'sitemap', 'monitoring',
  'rollback2', 'canary', 'version', 'test2', 'handover2',
] as const

export type SeedKey = typeof SEED_KEYS[number]

const LOADERS: Record<SeedKey, () => Promise<{ default: EntryRow[] }>> = {
  release: () => import('./seeds/release'),
  source: () => import('./seeds/source'),
  integrity: () => import('./seeds/integrity'),
  cdn: () => import('./seeds/cdn'),
  public_path: () => import('./seeds/public_path'),
  fallback: () => import('./seeds/fallback'),
  preload: () => import('./seeds/preload'),
  header: () => import('./seeds/header'),
  compression: () => import('./seeds/compression'),
  redirects: () => import('./seeds/redirects'),
  robot: () => import('./seeds/robot'),
  sitemap: () => import('./seeds/sitemap'),
  monitoring: () => import('./seeds/monitoring'),
  rollback2: () => import('./seeds/rollback2'),
  canary: () => import('./seeds/canary'),
  version: () => import('./seeds/version'),
  test2: () => import('./seeds/test2'),
  handover2: () => import('./seeds/handover2'),
}

const cache = new Map<string, EntryRow[]>()

export async function seedModule(key: SeedKey): Promise<EntryRow[]> {
  const cached = cache.get(key)
  if (cached) return JSON.parse(JSON.stringify(cached)) as EntryRow[]
  const module = await LOADERS[key]()
  cache.set(key, module.default)
  return JSON.parse(JSON.stringify(module.default)) as EntryRow[]
}

export async function seedByKey(key: string): Promise<EntryRow[]> {
  if (!(SEED_KEYS as readonly string[]).includes(key)) return []
  return seedModule(key as SeedKey)
}

export async function seedRows(keys: readonly SeedKey[] = SEED_KEYS): Promise<Record<string, EntryRow[]>> {
  const entries = await Promise.all(keys.map(async key => [key, await seedModule(key)] as const))
  return Object.fromEntries(entries)
}
