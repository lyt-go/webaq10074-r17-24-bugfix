import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "预载资源": "/dist/js/app.bundle.abc123.js", "加载阶段": "HTML解析阶段", "优先级": "最高",
      "稿件标识": "PREA-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "主JS预载优先级最高，关联资源清单SRCE-0001"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "预载资源": "/dist/css/theme.main.def456.css", "加载阶段": "关键CSS渲染", "优先级": "高",
      "稿件标识": "PREA-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "关键样式预加载已确认"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "预载资源": "/dist/fonts/custom.woff2", "加载阶段": "延迟加载", "优先级": "低",
      "稿件标识": "PREA-0003", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "字体延迟加载待优化"
    }
  ]

export default rows
