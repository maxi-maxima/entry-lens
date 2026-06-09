<div align="center">

# Entry Lens

**映射 npm 包入口，并发现损坏的 export 目标。**

[English](README.md)

</div>

现代 npm 包可能通过 `main`、`module`、`types`、`bin` 和嵌套 `exports` conditions 暴露入口。只要有一个文件路径缺失，即使本地构建通过，用户也可能无法导入。

`entry-lens` 会把 `package.json` 转成一张本地入口契约地图：

- 有哪些入口字段
- 它们指向哪些文件
- 这些文件是否存在
- 哪些 export subpath 有运行时目标但缺少 `types` condition

不执行包代码。不访问 registry。没有遥测。

## 文档

| English | 简体中文 |
| --- | --- |
| [README](README.md) | [README.zh-CN](README.zh-CN.md) |
| [Changelog](CHANGELOG.md) | [更新日志](CHANGELOG.zh-CN.md) |
| [Contributing](CONTRIBUTING.md) | [贡献指南](CONTRIBUTING.zh-CN.md) |
| [Security](SECURITY.md) | [安全说明](SECURITY.zh-CN.md) |

## 30 秒演示

```bash
npx github:maxi-maxima/entry-lens demo
```

示例输出：

```text
Entry Lens
Package: demo-entry
Entries: 7
Findings: 2

bin missing: ./dist/missing-cli.js [missing]
exports ./feature import: ./dist/feature/index.js [missing]
```

演示会写入：

- `reports/demo/entry-lens.json`
- `reports/demo/entry-lens.md`

## 扫描包

```bash
npx github:maxi-maxima/entry-lens scan .
```

常用变体：

```bash
# 写入 JSON 和 Markdown 报告
npx github:maxi-maxima/entry-lens scan . --out reports/entry-lens

# 输出机器可读 JSON
npx github:maxi-maxima/entry-lens scan . --json
```

## 发现项

| 发现项 | 严重度 | 含义 |
| --- | --- | --- |
| `missing-entry-target` | error | `main`、`types`、`bin` 或 `exports` 指向不存在的文件。 |
| `missing-export-types` | warning | 某个 export subpath 有运行时目标，但缺少 `types` condition。 |

## 检查范围

| 字段 | 支持情况 |
| --- | --- |
| `main` | 字符串路径存在性 |
| `module` | 字符串路径存在性 |
| `types` / `typings` | 字符串路径存在性 |
| `bin` | 字符串或对象映射路径存在性 |
| `exports` | 字符串目标和一层 condition 对象 |

## 为什么做这个

AI 生成和快速迭代的 TypeScript 包经常代码没问题，但包边界错了。消费者导入的不是你的 `src` 目录，而是 `package.json` 声明的入口。

`entry-lens` 是一个面向这个边界的小型审查产物。它不替代更完整的包正确性工具，而是用一张朴素地图展示声明入口和缺失目标。

## 与相邻工具的区别

需要更深入的发布和 TypeScript 解析检查时，用 `publint` 或 Are The Types Wrong。

需要检查 npm tarball 实际包含哪些文件时，用 `packlist-lens`。

需要在评审或发布前快速看到包入口声明时，用 `entry-lens`。

## GitHub Action

```yaml
name: Entry Lens

on:
  pull_request:

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Map package entries
        run: npx github:maxi-maxima/entry-lens scan . --out reports/entry-lens
```

## 开发

```bash
npm install
npm run check
node dist/cli.js demo
npm pack --dry-run --ignore-scripts
```

## 调研链接

- [Node.js packages: package entry points](https://nodejs.org/api/packages.html#package-entry-points)
- [npm package.json fields](https://docs.npmjs.com/cli/configuring-npm/package-json)
- [publint](https://github.com/bluwy/publint)
- [Are The Types Wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io)

## 许可证

MIT
