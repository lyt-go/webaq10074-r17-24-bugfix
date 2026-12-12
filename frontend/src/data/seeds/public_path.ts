import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "原始路径": "/dist/js/app.bundle.abc123.js", "公开路径": "/static/js/app.bundle.js", "映射规则": "前缀移除",
      "稿件标识": "PATH-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "JS入口公开路径映射已确认"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "原始路径": "/dist/css/theme.main.def456.css", "公开路径": "/assets/theme/theme.css", "映射规则": "路径拼接",
      "稿件标识": "PATH-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CSS公开路径重写待确认"
    },
    {
      "id": 3, "status": "已确认", "pending": false, "abnormal": false,
      "原始路径": "/dist/fonts/custom.woff2", "公开路径": "/static/fonts/custom.woff2", "映射规则": "别名映射",
      "稿件标识": "PATH-0003", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "字体文件路径映射完成"
    }
  ]

export default rows
