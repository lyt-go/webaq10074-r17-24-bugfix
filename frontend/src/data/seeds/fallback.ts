import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "原始资源": "/dist/js/app.bundle.abc123.js", "兜底资源": "/cdn-cache/js/app.bundle.fallback.js", "切换条件": "HTTP 5xx",
      "稿件标识": "FALL-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "主入口JS兜底方案，当CDN返回5xx时切换"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "原始资源": "/dist/css/theme.main.def456.css", "兜底资源": "/cdn-cache/css/theme.fallback.css", "切换条件": "超时",
      "稿件标识": "FALL-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CSS加载超时时切换兜底资源"
    },
    {
      "id": 3, "status": "草稿", "pending": true, "abnormal": false,
      "原始资源": "/dist/js/vendor.chunk.789.js", "兜底资源": "/cdn-cache/js/vendor.fallback.js", "切换条件": "连接失败",
      "稿件标识": "FALL-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "第三方chunk加载失败兜底预案"
    },
    {
      "id": 4, "status": "已撤回", "pending": false, "abnormal": true,
      "原始资源": "/dist/js/legacy.polyfill.old.js", "兜底资源": "/cdn-cache/js/polyfill.fallback.js", "切换条件": "内容校验失败",
      "稿件标识": "FALL-0004", "经手编辑": "王芳", "登记日期": "2025-11-01",
      "备注": "旧版兜底方案已撤回"
    }
  ]

export default rows
