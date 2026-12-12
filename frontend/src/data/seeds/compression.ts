import type { EntryRow } from '../types'

// 示例数据：仅在该模块首次打开时按需加载。
const rows: EntryRow[] = [
    {
      "id": 1, "status": "已确认", "pending": false, "abnormal": false,
      "资源类型": "JavaScript", "压缩方式": "Brotli", "压缩参数": "级别11",
      "稿件标识": "CMPR-0001", "经手编辑": "李明", "登记日期": "2025-12-01",
      "备注": "JS资源Brotli高压缩率配置，关联资源清单SRCE-0001"
    },
    {
      "id": 2, "status": "已确认", "pending": false, "abnormal": false,
      "资源类型": "CSS", "压缩方式": "Gzip", "压缩参数": "级别6",
      "稿件标识": "CMPR-0002", "经手编辑": "王芳", "登记日期": "2025-12-01",
      "备注": "CSS资源Gzip平衡压缩配置"
    },
    {
      "id": 3, "status": "待确认", "pending": true, "abnormal": false,
      "资源类型": "SVG", "压缩方式": "Brotli", "压缩参数": "最优压缩",
      "稿件标识": "CMPR-0003", "经手编辑": "赵强", "登记日期": "2025-12-02",
      "备注": "SVG矢量图像压缩配置待确认"
    },
    {
      "id": 4, "status": "草稿", "pending": true, "abnormal": false,
      "资源类型": "字体文件", "压缩方式": "无压缩", "压缩参数": "默认",
      "稿件标识": "CMPR-0004", "经手编辑": "孙红", "登记日期": "2025-12-03",
      "备注": "字体文件无需压缩"
    }
  ]

export default rows
