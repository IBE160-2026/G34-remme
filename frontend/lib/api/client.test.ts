import { analyze, fetchExample, fetchStatus } from "@/lib/api/client";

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

const RESULT = {
  match_score: 59,
  potential_score: 73,
  show_good_match: false,
  points_achieved: 6.5,
  points_max: 11,
  requirements: [
    {
      text: "Python",
      type: "must",
      status: "met",
      quote: "Python",
      hint: null,
      downgraded: false,
      rejected_quote: null,
      points: 2,
      points_max: 2,
    },
    {
      text: "Førerkort",
      type: "should",
      status: "missing",
      quote: null,
      hint: null,
      downgraded: true,
      rejected_quote: "Har førerkort",
      points: 0,
      points_max: 1,
    },
  ],
  counts: {
    met: { must: 2, should: 1, total: 3 },
    partial: { must: 1, should: 1, total: 2 },
    missing: { must: 1, should: 1, total: 2 },
    downgraded: 1,
  },
};

const FIELDS = { cv: "Min CV", annonse: "Min annonse" };

describe("analyze", () => {
  it("posts the fields as JSON with no-store and a timeout signal", async () => {
    const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
      async () =>
        new Response(JSON.stringify({ outcome: "result", result: RESULT }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const timeout = vi.spyOn(AbortSignal, "timeout");

    expect(await analyze(FIELDS)).toEqual({ outcome: "result", result: RESULT });
    expect(timeout).toHaveBeenCalledWith(90_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/analyze");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(String(init?.body))).toEqual(FIELDS);
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("accepts a null potential score", async () => {
    const result = { ...RESULT, potential_score: null };
    stubJson({ outcome: "result", result });
    expect(await analyze(FIELDS)).toEqual({ outcome: "result", result });
  });

  it.each([
    "no_requirements",
    "demo_requires_key",
    "text_too_long",
    "analysis_failed",
    "empty_input",
  ])("passes the message outcome %s through", async (outcome) => {
    stubJson({ outcome });
    expect(await analyze(FIELDS)).toEqual({ outcome });
  });

  it.each([
    ["422", { detail: [] }, 422],
    ["500", { outcome: "result", result: RESULT }, 500],
    ["empty object", {}, 200],
    ["unknown outcome", { outcome: "surprise" }, 200],
    ["null body", null, 200],
    ["result without result", { outcome: "result" }, 200],
    ["string match_score", { outcome: "result", result: { ...RESULT, match_score: "59" } }, 200],
    [
      "missing potential_score",
      { outcome: "result", result: { ...RESULT, potential_score: undefined } },
      200,
    ],
    [
      "non-boolean show_good_match",
      { outcome: "result", result: { ...RESULT, show_good_match: 1 } },
      200,
    ],
    [
      "missing points_max",
      { outcome: "result", result: { ...RESULT, points_max: undefined } },
      200,
    ],
    ["object requirements", { outcome: "result", result: { ...RESULT, requirements: {} } }, 200],
    ["null counts", { outcome: "result", result: { ...RESULT, counts: null } }, 200],
    [
      "counts without met",
      { outcome: "result", result: { ...RESULT, counts: { ...RESULT.counts, met: undefined } } },
      200,
    ],
    [
      "string partial.total",
      {
        outcome: "result",
        result: {
          ...RESULT,
          counts: { ...RESULT.counts, partial: { must: 1, should: 1, total: "2" } },
        },
      },
      200,
    ],
    [
      "missing downgraded count",
      {
        outcome: "result",
        result: { ...RESULT, counts: { ...RESULT.counts, downgraded: undefined } },
      },
      200,
    ],
    [
      "requirement without text",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], text: undefined }] },
      },
      200,
    ],
    [
      "missing points_achieved",
      { outcome: "result", result: { ...RESULT, points_achieved: undefined } },
      200,
    ],
    [
      "counts without partial",
      {
        outcome: "result",
        result: { ...RESULT, counts: { ...RESULT.counts, partial: undefined } },
      },
      200,
    ],
    [
      "counts without missing",
      {
        outcome: "result",
        result: { ...RESULT, counts: { ...RESULT.counts, missing: undefined } },
      },
      200,
    ],
    [
      "string met.must",
      {
        outcome: "result",
        result: {
          ...RESULT,
          counts: { ...RESULT.counts, met: { ...RESULT.counts.met, must: "1" } },
        },
      },
      200,
    ],
    [
      "requirement without status",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], status: undefined }] },
      },
      200,
    ],
    [
      "unknown requirement type",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], type: "could" }] },
      },
      200,
    ],
    [
      "non-boolean downgraded",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], downgraded: "no" }] },
      },
      200,
    ],
    [
      "numeric rejected_quote",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], rejected_quote: 5 }] },
      },
      200,
    ],
    [
      "missing quote",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], quote: undefined }] },
      },
      200,
    ],
    [
      "numeric quote",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], quote: 5 }] },
      },
      200,
    ],
    [
      "missing hint",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], hint: undefined }] },
      },
      200,
    ],
    [
      "numeric hint",
      {
        outcome: "result",
        result: { ...RESULT, requirements: [{ ...RESULT.requirements[0], hint: 5 }] },
      },
      200,
    ],
    ["null requirement", { outcome: "result", result: { ...RESULT, requirements: [null] } }, 200],
  ])("returns analysis_failed for %s", async (_name, body, status) => {
    stubJson(body, status);
    expect(await analyze(FIELDS)).toEqual({ outcome: "analysis_failed" });
  });

  it("returns analysis_failed when the body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not json", { status: 200 })),
    );
    expect(await analyze(FIELDS)).toEqual({ outcome: "analysis_failed" });
  });

  it("returns analysis_failed when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network down");
      }),
    );
    expect(await analyze(FIELDS)).toEqual({ outcome: "analysis_failed" });
  });

  it("returns analysis_failed on a timeout abort", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation timed out.", "TimeoutError");
      }),
    );
    expect(await analyze(FIELDS)).toEqual({ outcome: "analysis_failed" });
  });

  it("returns analysis_failed when the 90 s timeout signal fires", async () => {
    // The real signal would fire after 90 s; here it is already aborted with a TimeoutError.
    const fired = AbortSignal.abort(new DOMException("The operation timed out.", "TimeoutError"));
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(fired);
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      init?.signal?.throwIfAborted();
      return new Response(JSON.stringify({ outcome: "result", result: RESULT }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await analyze(FIELDS)).toEqual({ outcome: "analysis_failed" });
    expect(timeout).toHaveBeenCalledWith(90_000);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(fired);
  });

  it("never writes to the console", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method),
    );
    stubJson({ outcome: "result", result: RESULT });
    await analyze(FIELDS);
    stubJson({ detail: [] }, 422);
    await analyze(FIELDS);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
