import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "发布版本": "3.2.0", "资源清单": "/dist/app/v3.2.0/manifest.json", "发布时刻": "2025-12-01",
      "稿件标识": "RELS-0001", "经手编辑": "李明", "登记日期": "2025-12-01", "备注": "正式版本发布，关联版本对照VERS-0001"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "发布版本": "3.2.1-beta.1", "资源清单": "/dist/app/v3.2.1-beta/manifest.json", "发布时刻": "2025-12-03",
      "稿件标识": "RELS-0002", "经手编辑": "王芳", "登记日期": "2025-12-02", "备注": "Beta发布待审核，关联金丝雀CANA-0001"
    },
    {
      "id": 3, "status": "草稿", "pending": true, "abnormal": false,
      "发布版本": "3.1.5-hotfix", "资源清单": "/dist/app/v3.1.5/manifest.json", "发布时刻": "2025-11-15",
      "稿件标识": "RELS-0003", "经手编辑": "赵强", "登记日期": "2025-11-14", "备注": "热修复紧急发布"
    },
    {
      "id": 4, "status": "已撤回", "pending": false, "abnormal": true,
      "发布版本": "3.1.0", "资源清单": "/dist/app/v3.1.0/manifest.json", "发布时刻": "2025-10-01",
      "稿件标识": "RELS-0004", "经手编辑": "李明", "登记日期": "2025-09-28", "备注": "旧版本已废弃，已回滚至3.0.5"
    }
  ]

export default rows
