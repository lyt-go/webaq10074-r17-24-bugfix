// 按模块动态加载领域规则。工作台只在打开具体模块时才取该模块的校验与动作定义，
// 发布列表等列表操作不再附带其他模块（如可用性监控）的脚本正文。
const LOADERS = {
  release: () => import('./release'),
  source: () => import('./source'),
  integrity: () => import('./integrity'),
  cdn: () => import('./cdn'),
  public_path: () => import('./public_path'),
  fallback: () => import('./fallback'),
  preload: () => import('./preload'),
  header: () => import('./header'),
  compression: () => import('./compression'),
  redirects: () => import('./redirects'),
  robot: () => import('./robot'),
  sitemap: () => import('./sitemap'),
  monitoring: () => import('./monitoring'),
  rollback2: () => import('./rollback2'),
  canary: () => import('./canary'),
  version: () => import('./version'),
  test2: () => import('./test2'),
  handover2: () => import('./handover2'),
} as const

export type DomainKey = keyof typeof LOADERS

type DomainModule = {
  validate(values: Record<string, string>): string[]
  actionTarget(action: string): string | undefined
}

const cache = new Map<string, DomainModule>()

export async function domainFor(key: string): Promise<DomainModule> {
  const loader = LOADERS[key as DomainKey]
  if (!loader) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  const cached = cache.get(key)
  if (cached) return cached
  const module = await loader()
  if (typeof module.validate !== 'function' || typeof module.actionTarget !== 'function') {
    throw new Error(`模块 ${key} 缺少可用的领域规则`)
  }
  const domain = { validate: module.validate, actionTarget: module.actionTarget }
  cache.set(key, domain)
  return domain
}
