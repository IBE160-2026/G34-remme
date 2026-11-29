// Decides whether the `.next` build can be reused by the e2e suite. Pure apart from reading the
// file system; `serve.mjs` does the building and starting.
//
// Stale means: `.next/BUILD_ID` is missing, a build input (file or directory, so a deleted or
// renamed file counts too) is newer than it, or the stamp does not record the current
// BACKEND_URL (the `/api/*` rewrites are fixed at build time). A build without a stamp (left by
// `npm run build`) is taken to be built with BACKEND_URL unset.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const INPUT_DIRS = ["app", "components", "lib", "public"];
const INPUT_FILES = [
  "next.config.ts",
  "postcss.config.mjs",
  "tsconfig.json",
  "package.json",
  "package-lock.json",
];
const TEST_FILE = /\.test\.tsx?$/;

export function stampPath(root) {
  return join(root, ".next", "e2e-stamp.json");
}

/** The newest modification time among the build inputs and their directories (tests ignored). */
function newestInput(root) {
  let newest = 0;
  const visit = (path) => {
    const stat = statSync(path);
    if (stat.isDirectory()) {
      newest = Math.max(newest, stat.mtimeMs);
      for (const entry of readdirSync(path)) visit(join(path, entry));
    } else if (!TEST_FILE.test(path)) {
      newest = Math.max(newest, stat.mtimeMs);
    }
  };
  for (const name of [...INPUT_DIRS, ...INPUT_FILES]) {
    const path = join(root, name);
    if (existsSync(path)) visit(path);
  }
  return newest;
}

function recordedBackendUrl(root) {
  const stampFile = stampPath(root);
  if (!existsSync(stampFile)) return "";
  try {
    const stamp = JSON.parse(readFileSync(stampFile, "utf8"));
    return typeof stamp.backendUrl === "string" ? stamp.backendUrl : null;
  } catch {
    return null;
  }
}

/** Why the build under `root` must be rebuilt, or `null` when it can be reused. */
export function staleReason(root, backendUrl) {
  const buildIdFile = join(root, ".next", "BUILD_ID");
  if (!existsSync(buildIdFile)) return "no build";
  if (newestInput(root) > statSync(buildIdFile).mtimeMs) return "inputs changed";
  if (recordedBackendUrl(root) !== backendUrl) return "BACKEND_URL changed";
  return null;
}
