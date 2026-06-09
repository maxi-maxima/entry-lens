<div align="center">

# Entry Lens

**Map npm package entry points and catch broken export targets.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![package entries](https://img.shields.io/badge/package-entries-blue)]()

[简体中文](README.zh-CN.md)

</div>

Modern npm packages can expose entry points through `main`, `module`, `types`, `bin`, and nested `exports` conditions. One missing file can break users even when the package builds locally.

`entry-lens` turns `package.json` into a local entry contract map:

- which entry fields exist
- which files they point to
- whether those files exist on disk
- which export subpaths have runtime targets but no `types` condition

No package execution. No registry calls. No telemetry.

## Documentation

| English | 简体中文 |
| --- | --- |
| [README](README.md) | [README.zh-CN](README.zh-CN.md) |
| [Changelog](CHANGELOG.md) | [更新日志](CHANGELOG.zh-CN.md) |
| [Contributing](CONTRIBUTING.md) | [贡献指南](CONTRIBUTING.zh-CN.md) |
| [Security](SECURITY.md) | [安全说明](SECURITY.zh-CN.md) |

## 30 Second Demo

```bash
npx github:maxi-maxima/entry-lens demo
```

Example output:

```text
Entry Lens
Package: demo-entry
Entries: 7
Findings: 2

bin missing: ./dist/missing-cli.js [missing]
exports ./feature import: ./dist/feature/index.js [missing]
```

The demo writes:

- `reports/demo/entry-lens.json`
- `reports/demo/entry-lens.md`

## Scan A Package

```bash
npx github:maxi-maxima/entry-lens scan .
```

Useful variants:

```bash
# Write JSON and Markdown reports
npx github:maxi-maxima/entry-lens scan . --out reports/entry-lens

# Print machine-readable JSON
npx github:maxi-maxima/entry-lens scan . --json
```

## Findings

| Finding | Severity | Meaning |
| --- | --- | --- |
| `missing-entry-target` | error | `main`, `types`, `bin`, or `exports` points to a file that does not exist. |
| `missing-export-types` | warning | An export subpath has a runtime target but no `types` condition. |

## What It Checks

| Field | Supported |
| --- | --- |
| `main` | string path existence |
| `module` | string path existence |
| `types` / `typings` | string path existence |
| `bin` | string or object map path existence |
| `exports` | string targets and one-level condition objects |

## Why This Exists

AI-generated and fast-moving TypeScript packages often get the code right but the package boundary wrong. Consumers do not import your `src` tree; they import what `package.json` declares.

`entry-lens` is a small review artifact for that boundary. It complements heavier package correctness tools by showing a plain map of declared entry points and missing targets.

## How This Differs From Nearby Tools

Use `publint` or Are The Types Wrong for deeper package publishing and TypeScript resolution checks.

Use `packlist-lens` to inspect what would be included in the npm tarball.

Use `entry-lens` when you want a fast local map of package entry declarations before reviewing or publishing.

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

## Development

```bash
npm install
npm run check
node dist/cli.js demo
npm pack --dry-run --ignore-scripts
```

## Research Links

- [Node.js packages: package entry points](https://nodejs.org/api/packages.html#package-entry-points)
- [npm package.json fields](https://docs.npmjs.com/cli/configuring-npm/package-json)
- [publint](https://github.com/bluwy/publint)
- [Are The Types Wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io)

## License

MIT
