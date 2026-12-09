// Decides whether the `.next` build can be reused by the e2e suite. Pure apart from reading the
// file system; `serve.mjs` does the building and starting.
//
// Stale means: `.next/BUILD_ID` is missing; a build input (file or directory, so a deleted or
// renamed file counts too) is newer than the build; the frontend `.env*` files that Next loads at
// build time (`.env`, `.env.local`, `.env.production`, `.env.production.local`) differ from those
// the build saw; or the stamp
// does not record the current BACKEND_URL (the `/api/*` rewrites are fixed at build time).
//
// `serve.mjs` takes the stamp with `snapshot()` *before* `next build`, so an input edited while
// the build runs is newer than the recorded `inputsAt` and triggers a rebuild next time. A build
// without a stamp (left by `npm run build`) is taken to be built with BACKEND_URL unset and with
// no `.env*` files, and is compared against `BUILD_ID` alone.

import { createHash } from "node:crypto";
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
// The files `next build` loads (NODE_ENV=production).
const ENV_FILES = [".env", ".env.local", ".env.production", ".env.production.local"];
const NO_ENV_FILES = createHash("sha256").digest("hex");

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

/** A hash of the names and contents of the frontend `.env*` files that `next build` loads. */
function envHash(root) {
  const hash = createHash("sha256");
  const names = ENV_FILES.filter((name) => existsSync(join(root, name)));
  for (const name of names) {
    hash.update(`${name}\0`);
    hash.update(readFileSync(join(root, name)));
    hash.update("\0");
  }
  return hash.digest("hex");
}

/** The stamp to write after a successful build; take it before `next build` starts. */
export function snapshot(root, backendUrl) {
  return { backendUrl, inputsAt: newestInput(root), envHash: envHash(root) };
}

/** The recorded stamp, `{}` when there is none, or `null` when it cannot be read. */
function readStamp(root) {
  const stampFile = stampPath(root);
  if (!existsSync(stampFile)) return {};
  try {
    const stamp = JSON.parse(readFileSync(stampFile, "utf8"));
    return stamp !== null && typeof stamp === "object" ? stamp : null;
  } catch {
    return null;
  }
}

/** Why the build under `root` must be rebuilt, or `null` when it can be reused. */
export function staleReason(root, backendUrl) {
  const buildIdFile = join(root, ".next", "BUILD_ID");
  if (!existsSync(buildIdFile)) return "no build";
  const stamp = readStamp(root);
  let builtAt = statSync(buildIdFile).mtimeMs;
  if (typeof stamp?.inputsAt === "number") builtAt = Math.min(builtAt, stamp.inputsAt);
  if (newestInput(root) > builtAt) return "inputs changed";
  if ((stamp?.envHash ?? NO_ENV_FILES) !== envHash(root)) return ".env files changed";
  const recordedUrl = stamp === null ? null : (stamp.backendUrl ?? "");
  if (recordedUrl !== backendUrl) return "BACKEND_URL changed";
  return null;
}
