import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "来源路径": "/old-app", "目标路径": "/new-app", "状态码": "301",
      "稿件标识": "REDR-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "应用入口永久重定向，关联站点地图SMTM-0001"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "来源路径": "/api/v1", "目标路径": "/api/v2", "状态码": "302",
      "稿件标识": "REDR-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "API版本临时重定向，切换中"
    },
    {
      "id": 3, "status": "已确认", "pending": false, "abnormal": false,
      "来源路径": "/deprecated-page", "目标路径": "/410-gone", "状态码": "410",
      "稿件标识": "REDR-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "废弃页面标记Gone"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "来源路径": "/beta-app", "目标路径": "/stable-app", "状态码": "308",
      "稿件标识": "REDR-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "Beta版本永久重定向，关联金丝雀发布CANA-0001"
    }
  ]

export default rows
