# Changelog

## Unreleased

- Keep `--json` output on stdout when `scan` also writes reports with `--out`.

## 0.1.0

- Launch `entry-lens` with local npm package entry mapping.
- Add checks for missing `main`, `module`, `types`, `bin`, and `exports` targets.
- Add warning for export subpaths without a `types` condition.
- Add JSON and Markdown reports plus bilingual docs.
