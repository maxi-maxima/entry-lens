# 贡献指南

感谢你改进 `entry-lens`。

## 开发

```bash
npm install
npm run check
node dist/cli.js demo
```

## Pull Request 要求

- 保持检查本地化，并且不要执行包代码。
- 新增 package 入口形态时，需要增加测试。
- 用户可见行为变化时，同时更新英文和中文文档。
- 正常扫描过程中不要调用 npm registry API。
