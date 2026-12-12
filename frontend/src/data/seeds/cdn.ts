import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "分节点": "华东节点", "源路径": "/dist/js/app.bundle.abc123.js", "缓存策略": "30天",
      "稿件标识": "CDNP-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "主JS资源华东CDN分发，关联资源清单SRCE-0001"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "分节点": "全节点", "源路径": "/dist/css/theme.main.def456.css", "缓存策略": "永久缓存",
      "稿件标识": "CDNP-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CSS主题全节点分发已确认，关联资源清单SRCE-0002"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "分节点": "华南节点", "源路径": "/dist/js/vendor.chunk.789.js", "缓存策略": "7天",
      "稿件标识": "CDNP-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "第三方chunk华南节点分发待审核，关联资源清单SRCE-0003"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "分节点": "海外节点", "源路径": "/dist/fonts/custom.woff2", "缓存策略": "不缓存",
      "稿件标识": "CDNP-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "海外节点字体分发草稿状态"
    },
    {
      "id": 5, "status": "已撤回", "pending": false, "abnormal": true,
      "分节点": "华北节点", "源路径": "/dist/js/legacy.polyfill.old.js", "缓存策略": "30天",
      "稿件标识": "CDNP-0005", "经手编辑": "王芳", "登记日期": "2025-11-01",
      "备注": "旧版polyfill CDN已撤回，关联资源清单SRCE-0005"
    }
  ]

export default rows
