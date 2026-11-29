import { fetchExample, fetchStatus } from "@/lib/api/client";

function stubJson(body: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
    ),
  );
}

describe("fetchStatus", () => {
  it("returns the status for a well-formed 200", async () => {
    stubJson({ demo: true, max_chars: 15000 });
    expect(await fetchStatus()).toEqual({ demo: true, max_chars: 15000 });
  });

  it.each([
    ["string types", { demo: "true", max_chars: "15000" }],
    ["missing max_chars", { demo: false }],
    ["missing demo", { max_chars: 15000 }],
    ["null body", null],
    ["array body", []],
  ])("returns null for %s", async (_name, body) => {
    stubJson(body);
    expect(await fetchStatus()).toBeNull();
  });

  it("returns null for a non-200 response", async () => {
    stubJson({ demo: true, max_chars: 15000 }, 500);
    expect(await fetchStatus()).toBeNull();
  });

  it("returns null when the body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not json", { status: 200 })),
    );
    expect(await fetchStatus()).toBeNull();
  });
});

describe("fetchExample", () => {
  it("returns the example for a well-formed 200", async () => {
    stubJson({ cv: "c", annonse: "a" });
    expect(await fetchExample()).toEqual({ cv: "c", annonse: "a" });
  });

  it.each([
    ["null cv", { cv: null, annonse: "x" }],
    ["numeric annonse", { cv: "c", annonse: 5 }],
    ["missing annonse", { cv: "c" }],
    ["null body", null],
  ])("returns null for %s", async (_name, body) => {
    stubJson(body);
    expect(await fetchExample()).toBeNull();
  });

  it("returns null when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    );
    expect(await fetchExample()).toBeNull();
  });
});
