// Starts the production frontend for the e2e suite: `next build` only when the build is missing
// or stale (see `build-state.mjs`), then `next start` on 127.0.0.1:3000 in the foreground.

import { spawn, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { snapshot, stampPath, staleReason } from "./build-state.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
const backendUrl = process.env.BACKEND_URL ?? "";

// stderr, so the line shows in the Playwright log (webServer stdout is hidden by default).
const reason = staleReason(root, backendUrl);
if (reason === null) {
  console.error("[e2e] Reusing the existing .next build.");
} else {
  console.error(`[e2e] Building the frontend (${reason}).`);
  // Taken before the build, so an input edited while it runs makes the next run rebuild.
  const stamp = snapshot(root, backendUrl);
  const build = spawnSync(process.execPath, [nextBin, "build"], { cwd: root, stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
  writeFileSync(stampPath(root), `${JSON.stringify(stamp)}\n`);
}

const server = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", "3000"], {
  cwd: root,
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
