import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "目标URL": "https://app.example.com/healthz", "检查间隔": "30s", "超时阈值": "3s",
      "稿件标识": "MONI-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "应用主健康检查30秒频率"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "目标URL": "https://cdn.example.com/status.json", "检查间隔": "5m", "超时阈值": "10s",
      "稿件标识": "MONI-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CDN状态检查5分钟频率"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "目标URL": "https://api.example.com/v2/info", "检查间隔": "1m", "超时阈值": "5s",
      "稿件标识": "MONI-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "API V2状态监控待审核"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "目标URL": "http://legacy.example.com/monitoring", "检查间隔": "24h", "超时阈值": "30s",
      "稿件标识": "MONI-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "旧版HTTP站点低频率监控"
    }
  ]

export default rows
