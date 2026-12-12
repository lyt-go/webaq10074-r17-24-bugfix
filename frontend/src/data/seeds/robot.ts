import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "规则路径": "/dist/js/", "允许列表": "Googlebot", "禁止列表": "*",
      "稿件标识": "ROBT-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "JS目录禁止所有爬虫抓取，仅允许Googlebot"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "规则路径": "/public/assets/", "允许列表": "Googlebot Bingbot Baiduspider", "禁止列表": "*",
      "稿件标识": "ROBT-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "公共静态资源允许几大搜索引擎抓取"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "规则路径": "/admin/", "允许列表": "", "禁止列表": "Googlebot Bingbot Baiduspider Sogouspider *",
      "稿件标识": "ROBT-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "后台管理全面禁止爬虫"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "规则路径": "/api/internal/", "允许列表": "", "禁止列表": "* 360Spider",
      "稿件标识": "ROBT-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "内部API全面禁止爬虫抓取"
    }
  ]

export default rows
