import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ScanOptions {
  root: string;
}

export interface EntryPoint {
  field: string;
  exportKey?: string;
  condition?: string;
  target: string;
  exists: boolean;
}

export interface Finding {
  id: string;
  severity: "info" | "warning" | "error";
  field: string;
  message: string;
}

export interface ScanResult {
  root: string;
  packageName: string;
  entries: EntryPoint[];
  findings: Finding[];
}

export interface ReportFiles {
  json: string;
  markdown: string;
}

export async function scanEntries(options: ScanOptions): Promise<ScanResult> {
  const root = path.resolve(options.root);
  const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8")) as Record<string, unknown>;
  const entries = await collectEntries(root, packageJson);
  return {
    root,
    packageName: typeof packageJson.name === "string" ? packageJson.name : path.basename(root),
    entries,
    findings: makeFindings(entries)
  };
}

export async function writeReports(result: ScanResult, outDir: string): Promise<ReportFiles> {
  const resolved = path.resolve(outDir);
  await mkdir(resolved, { recursive: true });
  const json = path.join(resolved, "entry-lens.json");
  const markdown = path.join(resolved, "entry-lens.md");
  await writeFile(json, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  await writeFile(markdown, renderMarkdown(result), "utf8");
  return { json, markdown };
}

export function renderText(result: ScanResult): string {
  const lines = [
    "Entry Lens",
    `Package: ${result.packageName}`,
    `Root: ${result.root}`,
    `Entries: ${result.entries.length}`,
    `Findings: ${result.findings.length}`,
    ""
  ];

  for (const entry of result.entries) {
    const label = [entry.field, entry.exportKey, entry.condition].filter(Boolean).join(" ");
    lines.push(`${label}: ${entry.target} [${entry.exists ? "ok" : "missing"}]`);
  }

  if (result.findings.length > 0) {
    lines.push("", "Findings:");
    for (const finding of result.findings) {
      lines.push(`  - [${finding.severity}] ${finding.field}: ${finding.message}`);
    }
  }

  return `${lines.join("\n")}\n`;
}

export function renderMarkdown(result: ScanResult): string {
  const entryRows = result.entries
    .map(
      (entry) =>
        `| ${entry.field} | ${entry.exportKey ?? ""} | ${entry.condition ?? ""} | \`${entry.target}\` | ${
          entry.exists ? "ok" : "missing"
        } |`
    )
    .join("\n");
  const findingRows = result.findings
    .map((finding) => `| ${finding.severity} | ${finding.field} | ${finding.id} | ${finding.message} |`)
    .join("\n");

  return `# Entry Lens Report

| Field | Value |
| --- | --- |
| Package | \`${result.packageName}\` |
| Root | \`${result.root}\` |
| Entries | ${result.entries.length} |
| Findings | ${result.findings.length} |

## Entries

| Field | Export | Condition | Target | Status |
| --- | --- | --- | --- | --- |
${entryRows || "| - | - | - | - | - |"}

## Findings

| Severity | Field | Rule | Message |
| --- | --- | --- | --- |
${findingRows || "| - | - | - | - |"}
`;
}

async function collectEntries(root: string, packageJson: Record<string, unknown>): Promise<EntryPoint[]> {
  const entries: Array<Omit<EntryPoint, "exists">> = [];
  addStringField(entries, packageJson, "main");
  addStringField(entries, packageJson, "module");
  addStringField(entries, packageJson, "types");
  addStringField(entries, packageJson, "typings");
  addBinEntries(entries, packageJson.bin);
  addExports(entries, packageJson.exports);

  const resolved: EntryPoint[] = [];
  for (const entry of entries) {
    resolved.push({
      ...entry,
      exists: await pathExists(path.resolve(root, entry.target))
    });
  }
  return resolved.sort(
    (left, right) =>
      fieldRank(left.field) - fieldRank(right.field) ||
      (left.exportKey ?? "").localeCompare(right.exportKey ?? "") ||
      (left.condition ?? "").localeCompare(right.condition ?? "") ||
      left.target.localeCompare(right.target)
  );
}

function addStringField(entries: Array<Omit<EntryPoint, "exists">>, packageJson: Record<string, unknown>, field: string): void {
  const value = packageJson[field];
  if (typeof value === "string") entries.push({ field, target: value });
}

function addBinEntries(entries: Array<Omit<EntryPoint, "exists">>, bin: unknown): void {
  if (typeof bin === "string") {
    entries.push({ field: "bin", target: bin });
  } else if (isRecord(bin)) {
    for (const [name, target] of Object.entries(bin)) {
      if (typeof target === "string") entries.push({ field: "bin", exportKey: name, target });
    }
  }
}

function addExports(entries: Array<Omit<EntryPoint, "exists">>, exportsValue: unknown): void {
  if (typeof exportsValue === "string") {
    entries.push({ field: "exports", exportKey: ".", target: exportsValue });
  } else if (isRecord(exportsValue)) {
    for (const [key, value] of Object.entries(exportsValue)) {
      if (typeof value === "string") {
        entries.push({ field: "exports", exportKey: key, target: value });
      } else if (isRecord(value)) {
        for (const [condition, target] of Object.entries(value)) {
          if (typeof target === "string") {
            entries.push({ field: "exports", exportKey: key, condition, target });
          }
        }
      }
    }
  }
}

function makeFindings(entries: EntryPoint[]): Finding[] {
  const findings: Finding[] = [];
  for (const entry of entries) {
    if (!entry.exists) {
      findings.push({
        id: "missing-entry-target",
        severity: "error",
        field: entry.field,
        message: `${entry.field}${entry.exportKey ? ` ${entry.exportKey}` : ""}${
          entry.condition ? ` ${entry.condition}` : ""
        } points to missing file ${entry.target}.`
      });
    }
  }

  const exportKeys = new Map<string, EntryPoint[]>();
  for (const entry of entries.filter((item) => item.field === "exports" && item.exportKey)) {
    const list = exportKeys.get(entry.exportKey!) ?? [];
    list.push(entry);
    exportKeys.set(entry.exportKey!, list);
  }
  for (const [key, list] of exportKeys) {
    const hasRuntime = list.some((entry) => entry.condition === "import" || entry.condition === "require" || !entry.condition);
    const hasTypes = list.some((entry) => entry.condition === "types");
    if (hasRuntime && !hasTypes) {
      findings.push({
        id: "missing-export-types",
        severity: "warning",
        field: "exports",
        message: `Export ${key} has a runtime target but no types condition.`
      });
    }
  }

  return findings.sort((left, right) => left.field.localeCompare(right.field) || left.id.localeCompare(right.id));
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fieldRank(field: string): number {
  return { main: 0, module: 1, types: 2, typings: 3, bin: 4, exports: 5 }[field] ?? 100;
}
