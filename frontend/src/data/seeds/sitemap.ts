import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "入口路径": "/new-app", "更新时间": "2025-12-01", "优先级": "1.0",
      "稿件标识": "SMTM-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "应用主入口最高优先级"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "入口路径": "/public/about", "更新时间": "2025-12-01", "优先级": "0.8",
      "稿件标识": "SMTM-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "关于页面高优先级"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "入口路径": "/help/docs", "更新时间": "2025-12-02", "优先级": "0.5",
      "稿件标识": "SMTM-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "帮助文档页面待审核"
    }
  ]

export default rows
