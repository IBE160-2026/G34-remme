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
