import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { describe, expect, test } from "vitest";
import { scanEntries } from "../src/index.js";

const execFileAsync = promisify(execFile);

async function makeWorkspace(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "entry-lens-"));
  await mkdir(path.join(root, "dist", "feature"), { recursive: true });
  await writeFile(path.join(root, "dist", "index.js"), "export const ok = true;\n");
  await writeFile(path.join(root, "dist", "index.d.ts"), "export declare const ok: true;\n");
  await writeFile(path.join(root, "dist", "cli.js"), "#!/usr/bin/env node\n");
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify(
      {
        name: "demo-entry",
        main: "./dist/index.js",
        types: "./dist/index.d.ts",
        bin: {
          demo: "./dist/cli.js",
          missing: "./dist/missing-cli.js"
        },
        exports: {
          ".": {
            types: "./dist/index.d.ts",
            import: "./dist/index.js"
          },
          "./feature": {
            import: "./dist/feature/index.js"
          }
        }
      },
      null,
      2
    )
  );
  return root;
}

describe("scanEntries", () => {
  test("maps package entry fields and export conditions", async () => {
    const root = await makeWorkspace();

    const result = await scanEntries({ root });

    expect(result.entries).toContainEqual(
      expect.objectContaining({ field: "main", target: "./dist/index.js", exists: true })
    );
    expect(result.entries).toContainEqual(
      expect.objectContaining({ field: "bin", exportKey: "missing", target: "./dist/missing-cli.js", exists: false })
    );
    expect(result.entries).toContainEqual(
      expect.objectContaining({ field: "exports", exportKey: "./feature", condition: "import", exists: false })
    );
  });

  test("flags missing entry targets", async () => {
    const root = await makeWorkspace();

    const result = await scanEntries({ root });

    expect(result.findings).toContainEqual(
      expect.objectContaining({
        id: "missing-entry-target",
        severity: "error",
        field: "bin"
      })
    );
  });

  test("flags subpath exports that omit a types condition", async () => {
    const root = await makeWorkspace();

    const result = await scanEntries({ root });

    expect(result.findings).toContainEqual(
      expect.objectContaining({
        id: "missing-export-types",
        severity: "warning",
        field: "exports"
      })
    );
  });

  test("prints JSON while writing reports", async () => {
    const root = await makeWorkspace();
    const out = path.join(root, "reports");

    const { stdout } = await execFileAsync(process.execPath, [
      "--import",
      "tsx",
      path.resolve("src", "cli.ts"),
      "scan",
      root,
      "--json",
      "--out",
      out
    ]);

    expect(JSON.parse(stdout)).toMatchObject({ packageName: "demo-entry" });
    await expect(readFile(path.join(out, "entry-lens.json"), "utf8")).resolves.toContain('"packageName": "demo-entry"');
  });
});
