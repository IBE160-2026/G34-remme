// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { snapshot, stampPath, staleReason } from "./build-state.mjs";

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

  it("rebuilds when an input was edited while the build ran", () => {
    // The snapshot is taken before the build; the edit lands before BUILD_ID is written.
    const stamp = snapshot(root, "");
    file("components/banner.tsx", new Date("2026-01-01T12:00:00Z"));
    dir("components");
    writeFileSync(stampPath(root), JSON.stringify(stamp));
    expect(staleReason(root, "")).toBe("inputs changed");
  });

  it("reuses a build whose stamp matches the inputs, .env files and BACKEND_URL", () => {
    file(".env.local");
    writeFileSync(stampPath(root), JSON.stringify(snapshot(root, "http://backend:8000")));
    expect(staleReason(root, "http://backend:8000")).toBeNull();
  });

  it("rebuilds when a frontend .env file is added, changed or removed", () => {
    writeFileSync(stampPath(root), JSON.stringify(snapshot(root, "")));
    file(".env.local");
    expect(staleReason(root, "")).toBe(".env files changed");

    writeFileSync(stampPath(root), JSON.stringify(snapshot(root, "")));
    writeFileSync(join(root, ".env.local"), "BACKEND_URL=http://127.0.0.1:8001");
    utimesSync(join(root, ".env.local"), OLD, OLD);
    expect(staleReason(root, "")).toBe(".env files changed");

    writeFileSync(stampPath(root), JSON.stringify(snapshot(root, "")));
    unlinkSync(join(root, ".env.local"));
    expect(staleReason(root, "")).toBe(".env files changed");
  });

  it("rebuilds a build without a stamp when a frontend .env file exists", () => {
    file(".env.local");
    expect(staleReason(root, "")).toBe(".env files changed");
  });

  it("ignores .env files that next build does not load", () => {
    file(".env.example");
    file(".env.development.local");
    expect(staleReason(root, "")).toBeNull();
  });

  it("rebuilds when a frontend .env file was changed while the build ran", () => {
    file(".env.local");
    const stamp = snapshot(root, "");
    writeFileSync(join(root, ".env.local"), "BACKEND_URL=http://127.0.0.1:8001");
    utimesSync(join(root, ".env.local"), OLD, OLD);
    writeFileSync(stampPath(root), JSON.stringify(stamp));
    expect(staleReason(root, "")).toBe(".env files changed");
  });

  it("treats an old stamp without envHash as built with no .env files", () => {
    writeFileSync(stampPath(root), JSON.stringify({ backendUrl: "" }));
    expect(staleReason(root, "")).toBeNull();
    file(".env.local");
    expect(staleReason(root, "")).toBe(".env files changed");
  });

  it("keeps BUILD_ID as the bound when the stamp's inputsAt is later", () => {
    file("components/banner.tsx", NEWER);
    dir("components");
    const later = new Date("2026-01-04T00:00:00Z").getTime();
    writeFileSync(stampPath(root), JSON.stringify({ ...snapshot(root, ""), inputsAt: later }));
    expect(staleReason(root, "")).toBe("inputs changed");
  });

  it("rebuilds when the stamp cannot be read", () => {
    writeFileSync(stampPath(root), "{not json");
    expect(staleReason(root, "")).toBe("BACKEND_URL changed");
  });
});
