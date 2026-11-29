// Mirror of the backend input rules (AD-13). One character = one Unicode code point.

export function countChars(s: string): number {
  return Array.from(s).length;
}

export function isBlank(s: string): boolean {
  return s.trim() === "";
}

export function isTooLong(s: string, max: number): boolean {
  return countChars(s) > max;
}

export function normalizeNewlines(s: string): string {
  return s.replace(/\r\n/g, "\n");
}
