import { clearAnnonse, loadFields, saveFields, STORAGE_KEY } from "@/lib/storage";

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("loadFields", () => {
  it("returns empty fields when nothing is stored", () => {
    expect(loadFields()).toEqual({ cv: "", annonse: "" });
  });

  it("returns stored v1 fields", () => {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, cv: "c", annonse: "a" }));
    expect(loadFields()).toEqual({ cv: "c", annonse: "a" });
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["wrong version", JSON.stringify({ v: 2, cv: "c", annonse: "a" })],
    ["non-string cv", JSON.stringify({ v: 1, cv: 5, annonse: "a" })],
    ["non-string annonse", JSON.stringify({ v: 1, cv: "c", annonse: null })],
    ["missing field", JSON.stringify({ v: 1, cv: "c" })],
    ["null", "null"],
    ["array", "[]"],
  ])("returns empty fields for %s", (_name, raw) => {
    window.sessionStorage.setItem(STORAGE_KEY, raw);
    expect(loadFields()).toEqual({ cv: "", annonse: "" });
  });

  it("returns empty fields when sessionStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadFields()).toEqual({ cv: "", annonse: "" });
  });
});

describe("saveFields", () => {
  it("writes the v1 envelope under the storage key", () => {
    saveFields({ cv: "c", annonse: "a" });
    expect(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "")).toEqual({
      v: 1,
      cv: "c",
      annonse: "a",
    });
  });

  it("swallows storage errors", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => saveFields({ cv: "c", annonse: "a" })).not.toThrow();
  });

  it("round-trips through loadFields", () => {
    saveFields({ cv: "x\r\ny", annonse: "😀" });
    expect(loadFields()).toEqual({ cv: "x\r\ny", annonse: "😀" });
  });
});

describe("clearAnnonse", () => {
  it("empties the ad, keeps the CV and writes the v1 envelope", () => {
    saveFields({ cv: "c", annonse: "a" });
    clearAnnonse();
    expect(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "")).toEqual({
      v: 1,
      cv: "c",
      annonse: "",
    });
  });

  it("writes empty fields when nothing is stored", () => {
    clearAnnonse();
    expect(loadFields()).toEqual({ cv: "", annonse: "" });
  });
});
