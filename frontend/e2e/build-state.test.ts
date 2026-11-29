// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { stampPath, staleReason } from "./build-state.mjs";

const OLD = new Date("2026-01-01T00:00:00Z");
const BUILT = new Date("2026-01-02T00:00:00Z");
const NEWER = new Date("2026-01-03T00:00:00Z");

let root: string;

function file(path: string, time = OLD) {
  const full = join(root, path);
  writeFileSync(full, "x");
  utimesSync(full, time, time);
}

function dir(path: string, time = OLD) {
  utimesSync(join(root, path), time, time);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "build-state-"));
  mkdirSync(join(root, "components"));
  mkdirSync(join(root, ".next"));
  file("components/banner.tsx");
  file("components/banner.test.tsx");
  file("package.json");
  dir("components");
  file(".next/BUILD_ID", BUILT);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("staleReason", () => {
  it("reuses a build that is newer than every input", () => {
    expect(staleReason(root, "")).toBeNull();
  });

  it("builds when there is no BUILD_ID", () => {
    unlinkSync(join(root, ".next/BUILD_ID"));
    expect(staleReason(root, "")).toBe("no build");
  });

  it("rebuilds when a component is newer than the build", () => {
    file("components/banner.tsx", NEWER);
    dir("components");
    expect(staleReason(root, "")).toBe("inputs changed");
  });

  it("ignores test files", () => {
    file("components/banner.test.tsx", NEWER);
    dir("components");
    expect(staleReason(root, "")).toBeNull();
  });

  it("rebuilds when an input file was deleted", () => {
    unlinkSync(join(root, "components/banner.tsx"));
    expect(staleReason(root, "")).toBe("inputs changed");
  });

  it("rebuilds when the stamp records another BACKEND_URL", () => {
    file(".next/e2e-stamp.json");
    writeFileSync(stampPath(root), JSON.stringify({ backendUrl: "http://backend:8000" }));
    expect(staleReason(root, "")).toBe("BACKEND_URL changed");
    expect(staleReason(root, "http://backend:8000")).toBeNull();
  });
});
