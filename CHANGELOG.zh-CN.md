# 更新日志

## 未发布

- `scan` 同时使用 `--json` 和 `--out` 写入报告时，仍在标准输出保留 JSON。

## 0.1.0

- 发布 `entry-lens`，支持本地映射 npm 包入口。
- 增加 `main`、`module`、`types`、`bin` 和 `exports` 目标缺失检查。
- 增加 export subpath 缺少 `types` condition 的 warning。
- 增加 JSON、Markdown 报告和双语文档。
