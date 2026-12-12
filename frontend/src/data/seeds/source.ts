import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "资源路径": "/dist/js/app.bundle.abc123.js", "哈希指纹": "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2",
      "加载顺序": "1", "稿件标识": "SRCE-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "主应用JS入口，关联完整性校验INTG-0001和CDN分发CDNP-0001"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "资源路径": "/dist/css/theme.main.def456.css", "哈希指纹": "b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3",
      "加载顺序": "2", "稿件标识": "SRCE-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "主题CSS，关联压缩配置CMPR-0001"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "资源路径": "/dist/js/vendor.chunk.789.js", "哈希指纹": "c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4",
      "加载顺序": "3", "稿件标识": "SRCE-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "第三方供应商chunk包，关联完整性校验INTG-0002"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "资源路径": "/dist/js/lazy-loader.modern.js", "哈希指纹": "d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5",
      "加载顺序": "5", "稿件标识": "SRCE-0004", "经手编辑": "李明", "登记日期": "2025-12-03",
      "备注": "延迟加载模块，关联预载清单PREA-0002"
    },
    {
      "id": 5, "status": "已撤回", "pending": false, "abnormal": true,
      "资源路径": "/dist/js/legacy.polyfill.old.js", "哈希指纹": "e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6",
      "加载顺序": "8", "稿件标识": "SRCE-0005", "经手编辑": "王芳", "登记日期": "2025-11-01",
      "备注": "旧版polyfill已废弃，关联回滚预案ROLB-0003"
    }
  ]

export default rows
