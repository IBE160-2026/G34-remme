import type { components } from "@/lib/api/types.gen";

export type StatusResponse = components["schemas"]["StatusResponse"];
export type ExampleResponse = components["schemas"]["ExampleResponse"];

async function getJson(path: string): Promise<unknown> {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function fetchStatus(): Promise<StatusResponse | null> {
  const body = await getJson("/api/status");
  if (!isRecord(body)) return null;
  if (typeof body.demo !== "boolean" || typeof body.max_chars !== "number") return null;
  return { demo: body.demo, max_chars: body.max_chars };
}

export async function fetchExample(): Promise<ExampleResponse | null> {
  const body = await getJson("/api/example");
  if (!isRecord(body)) return null;
  if (typeof body.cv !== "string" || typeof body.annonse !== "string") return null;
  return { cv: body.cv, annonse: body.annonse };
}

export type AnalyzeRequest = components["schemas"]["AnalyzeRequest"];
export type AnalysisResult = components["schemas"]["AnalysisResult"];
type ResultResponse = components["schemas"]["ResultResponse"];
type MessageResponse = components["schemas"]["MessageResponse"];

/** What `analyze()` resolves to: a result, or one of the message outcomes. */
export type AnalyzeOutcome =
  | { outcome: ResultResponse["outcome"]; result: AnalysisResult }
  | { outcome: MessageResponse["outcome"] };

// A record, so the compiler requires every outcome in the generated contract (AD-5): a new
// outcome from the backend fails the build here instead of becoming `analysis_failed`.
const MESSAGE_OUTCOME_SET: Record<MessageResponse["outcome"], true> = {
  empty_input: true,
  text_too_long: true,
  demo_requires_key: true,
  no_requirements: true,
  analysis_failed: true,
};
const MESSAGE_OUTCOMES = Object.keys(MESSAGE_OUTCOME_SET) as MessageResponse["outcome"][];

const FAILED: AnalyzeOutcome = { outcome: "analysis_failed" };

function isMessageOutcome(value: unknown): value is MessageResponse["outcome"] {
  return MESSAGE_OUTCOMES.some((outcome) => outcome === value);
}

function isStatusCounts(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.must === "number" &&
    typeof value.should === "number" &&
    typeof value.total === "number"
  );
}

function isCounts(value: unknown): boolean {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    isStatusCounts(value.met) &&
    isStatusCounts(value.partial) &&
    isStatusCounts(value.missing) &&
    typeof value.downgraded === "number"
  );
}

function isRequirement(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.text === "string" &&
    (value.type === "must" || value.type === "should") &&
    (value.status === "met" || value.status === "partial" || value.status === "missing") &&
    (value.quote === null || typeof value.quote === "string") &&
    (value.hint === null || typeof value.hint === "string") &&
    typeof value.downgraded === "boolean" &&
    (value.rejected_quote === null || typeof value.rejected_quote === "string")
  );
}

/** Checks the fields the result views read; the backend contract guarantees the rest. */
function isAnalysisResult(value: unknown): value is AnalysisResult {
  return (
    isRecord(value) &&
    typeof value.match_score === "number" &&
    (value.potential_score === null || typeof value.potential_score === "number") &&
    typeof value.show_good_match === "boolean" &&
    typeof value.points_achieved === "number" &&
    typeof value.points_max === "number" &&
    Array.isArray(value.requirements) &&
    value.requirements.every(isRequirement) &&
    isCounts(value.counts)
  );
}

/**
 * Sends one analysis request. Always resolves to a known outcome: any failure (non-200,
 * rejection, timeout, non-JSON, unknown outcome, malformed result) becomes `analysis_failed`.
 * Never logs the request or the response.
 */
export async function analyze(fields: AnalyzeRequest): Promise<AnalyzeOutcome> {
  const request: AnalyzeRequest = { cv: fields.cv, annonse: fields.annonse };
  let body: unknown;
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });
    if (response.status !== 200) return FAILED;
    body = await response.json();
  } catch {
    return FAILED;
  }
  if (!isRecord(body)) return FAILED;
  if (body.outcome === "result") {
    return isAnalysisResult(body.result) ? { outcome: "result", result: body.result } : FAILED;
  }
  if (isMessageOutcome(body.outcome)) return { outcome: body.outcome };
  return FAILED;
}
