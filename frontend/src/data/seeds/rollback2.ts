import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "预案对象": "App v3.2.0 Release", "触发条件": "性能降级", "回滚动作": "版本回退",
      "稿件标识": "ROLB-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "性能下降超10%时回退至v3.1.5"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "预案对象": "App v3.2.1-beta.1 Canary", "触发条件": "自动检测", "回滚动作": "流量切回",
      "稿件标识": "ROLB-0002", "经手编辑": "王芳", "登记日期": "2025-12-03",
      "备注": "金丝雀发布流量切回预案，关联金丝雀CANA-0001"
    },
    {
      "id": 3, "status": "已确认", "pending": false, "abnormal": false,
      "预案对象": "Legacy Polyfill Removal", "触发条件": "数据异常", "回滚动作": "备份恢复",
      "稿件标识": "ROLB-0003", "经手编辑": "赵强", "登记日期": "2025-11-15",
      "备注": "旧polyfill删除后的数据异常回滚预案"
    }
  ]

export default rows
