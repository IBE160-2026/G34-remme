// The only module that touches sessionStorage (AR9/FR2).

export type Fields = { cv: string; annonse: string };

export const STORAGE_KEY = "cvjobb:fields";

const EMPTY: Fields = { cv: "", annonse: "" };

export function loadFields(): Fields {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) return { ...EMPTY };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { ...EMPTY };
    const { v, cv, annonse } = parsed as Record<string, unknown>;
    if (v !== 1 || typeof cv !== "string" || typeof annonse !== "string") return { ...EMPTY };
    return { cv, annonse };
  } catch {
    return { ...EMPTY };
  }
}

export function saveFields(fields: Fields): void {
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, cv: fields.cv, annonse: fields.annonse }),
    );
  } catch {
    // Storage full or blocked: the fields still live in React state.
  }
}

/** Empties the ad and keeps the CV («Analyser ny annonse»). */
export function clearAnnonse(): void {
  const { cv } = loadFields();
  saveFields({ cv, annonse: "" });
}
