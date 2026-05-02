#!/usr/bin/env node
// One-shot setup for someone running AIMAP for the first time.
// Cross-platform (works on macOS / Linux / Windows). Run via `pnpm setup`.

import { spawnSync } from "node:child_process";
import { existsSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

function step(msg) {
  console.log(`\n[36m▸[0m ${msg}`);
}
function ok(msg) {
  console.log(`  [32m✓[0m ${msg}`);
}
function fail(msg) {
  console.error(`  [31m✗[0m ${msg}`);
  process.exit(1);
}

// 1. Node version check
step("Checking Node.js version");
const major = Number(process.versions.node.split(".")[0]);
if (Number.isNaN(major) || major < 20) {
  fail(
    `Node ${process.versions.node} is too old. Install Node 20+ from https://nodejs.org`,
  );
}
ok(`Node ${process.versions.node}`);

// 2. pnpm presence check
step("Checking pnpm");
const which = spawnSync(process.platform === "win32" ? "where" : "which", ["pnpm"], {
  encoding: "utf8",
});
if (which.status !== 0) {
  fail(
    "pnpm is not installed. Install it with: corepack enable && corepack prepare pnpm@latest --activate",
  );
}
ok("pnpm found");

// 3. backend/.env scaffold
step("Setting up backend/.env");
const envPath = resolve(root, "backend", ".env");
const envExample = resolve(root, "backend", ".env.example");
if (existsSync(envPath)) {
  ok("backend/.env already exists — leaving it alone");
} else {
  if (!existsSync(envExample)) fail(`Missing ${envExample}`);
  copyFileSync(envExample, envPath);
  ok("Copied backend/.env.example → backend/.env");
  console.log(
    "    [33m![0m Now open backend/.env and paste your DeepSeek API key.",
  );
  console.log("      Get one at https://platform.deepseek.com/");
}

// 4. Install dependencies in root, backend, frontend
const installs = [
  { label: "root (concurrently)", cwd: root },
  { label: "backend", cwd: resolve(root, "backend") },
  { label: "frontend", cwd: resolve(root, "frontend") },
];
for (const { label, cwd } of installs) {
  step(`Installing dependencies — ${label}`);
  const r = spawnSync("pnpm", ["install"], { cwd, stdio: "inherit", shell: true });
  if (r.status !== 0) fail(`pnpm install failed in ${cwd}`);
  ok(`Installed ${label}`);
}

console.log("\n[32m✓ Setup complete.[0m\n");
console.log("Next steps:");
console.log("  1. Make sure backend/.env contains your DEEPSEEK_API_KEY.");
console.log("  2. pnpm dev");
console.log("  3. Open http://127.0.0.1:5173\n");
