import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "目标URL": "https://app.example.com/index.html", "头名称": "Content-Security-Policy", "预期值": "default-src 'self'",
      "稿件标识": "HDRS-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "CSP策略配置检查通过"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "目标URL": "https://app.example.com/index.html", "头名称": "X-Frame-Options", "预期值": "DENY",
      "稿件标识": "HDRS-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "防止点击劫持策略检查通过"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "目标URL": "https://cdn.example.com/static/js/app.js", "头名称": "Cache-Control", "预期值": "public, max-age=2592000",
      "稿件标识": "HDRS-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "CDN资源缓存策略待审核"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "目标URL": "http://legacy.example.com/old.html", "头名称": "Strict-Transport-Security", "预期值": "max-age=31536000",
      "稿件标识": "HDRS-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "旧版HTTP站点需升级HTTPS"
    }
  ]

export default rows
