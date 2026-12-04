#!/usr/bin/env node
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderText, scanEntries, writeReports } from "./index.js";

interface CliOptions {
  command: "scan" | "demo" | "help";
  root: string;
  json: boolean;
  out?: string;
}

async function main(argv: string[] = process.argv.slice(2)): Promise<void> {
  const options = parseArgs(argv);
  if (options.command === "help") {
    console.log(helpText());
    return;
  }

  if (options.command === "demo") {
    const demoRoot = await createDemoWorkspace(options.out ?? path.join(process.cwd(), "reports", "demo-workspace"));
    const result = await scanEntries({ root: demoRoot });
    const reportDir = path.join(process.cwd(), "reports", "demo");
    await writeReports(result, reportDir);
    console.log(options.json ? JSON.stringify(result, null, 2) : renderText(result));
    if (!options.json) console.log(`Reports written to ${reportDir}`);
    return;
  }

  const result = await scanEntries({ root: options.root });
  if (options.out) {
    const files = await writeReports(result, options.out);
    console.log(options.json ? JSON.stringify(result, null, 2) : renderText(result));
    if (!options.json) console.log(`Reports written to ${files.markdown}`);
    return;
  }

  console.log(options.json ? JSON.stringify(result, null, 2) : renderText(result));
}

function parseArgs(argv: string[]): CliOptions {
  const args = [...argv];
  const command = readCommand(args);
  let root = process.cwd();
  let json = false;
  let out: string | undefined;

  while (args.length > 0) {
    const arg = args.shift();
    if (!arg) break;
    if (arg === "--help" || arg === "-h") return { command: "help", root, json, out };
    if (arg === "--root") {
      root = requireValue(args, "--root");
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--out") {
      out = requireValue(args, "--out");
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown option ${arg}`);
    } else {
      root = arg;
    }
  }

  return { command, root, json, out };
}

function readCommand(args: string[]): CliOptions["command"] {
  const first = args[0];
  if (first === "scan" || first === "demo") {
    args.shift();
    return first;
  }
  if (first === "help" || first === "--help" || first === "-h") {
    args.shift();
    return "help";
  }
  return "scan";
}

function requireValue(args: string[], option: string): string {
  const value = args.shift();
  if (!value || value.startsWith("--")) throw new Error(`${option} requires a value`);
  return value;
}

async function createDemoWorkspace(root: string): Promise<string> {
  const resolved = path.resolve(root);
  await rm(resolved, { recursive: true, force: true });
  await mkdir(path.join(resolved, "dist"), { recursive: true });
  await writeFile(path.join(resolved, "dist", "index.js"), "export const ok = true;\n", "utf8");
  await writeFile(path.join(resolved, "dist", "index.d.ts"), "export declare const ok: true;\n", "utf8");
  await writeFile(path.join(resolved, "dist", "cli.js"), "#!/usr/bin/env node\n", "utf8");
  await writeFile(
    path.join(resolved, "package.json"),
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
    ),
    "utf8"
  );
  return resolved;
}

function helpText(): string {
  return `entry-lens

Map npm package entry points and catch broken export targets.

Usage:
  entry-lens scan [root] [--json] [--out <dir>]
  entry-lens demo [--json] [--out <workspace-dir>]

Examples:
  entry-lens scan .
  entry-lens scan . --out reports/entry-lens
  entry-lens demo
`;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`entry-lens: ${message}`);
  process.exitCode = 1;
});
