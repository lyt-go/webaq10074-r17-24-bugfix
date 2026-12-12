import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "校验对象": "/dist/js/app.bundle.abc123.js", "校验算法": "SHA-512", "校验结果": "通过",
      "稿件标识": "INTG-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "主应用JS完整性校验通过，关联资源清单SRCE-0001"
    },
    {
      "id": 2, "status": "待确认", "pending": true, "abnormal": false,
      "校验对象": "/dist/js/vendor.chunk.789.js", "校验算法": "SHA-256", "校验结果": "待查",
      "稿件标识": "INTG-0002", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "供应商chunk校验待查，哈希值需进一步验证"
    },
    {
      "id": 3, "status": "已确认", "pending": false, "abnormal": false,
      "校验对象": "/dist/css/theme.main.def456.css", "校验算法": "SHA-384", "校验结果": "通过",
      "稿件标识": "INTG-0003", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CSS完整性校验通过"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "校验对象": "/dist/fonts/custom.woff2", "校验算法": "MD5", "校验结果": "部分合格",
      "稿件标识": "INTG-0004", "经手编辑": "李明", "登记日期": "2025-12-03",
      "备注": "字体文件MD5校验不完整，建议升级至SHA-512"
    }
  ]

export default rows
