import * as messages from "@/lib/messages";
import { formatCharCount, NBSP } from "@/lib/messages";

describe("formatCharCount", () => {
  it("groups thousands with a no-break space", () => {
    expect(formatCharCount(357, 15000)).toBe(`357 / 15${NBSP}000 tegn`);
    expect(formatCharCount(15001, 15000)).toBe(`15${NBSP}001 / 15${NBSP}000 tegn`);
    expect(formatCharCount(1234567, 15000)).toBe(`1${NBSP}234${NBSP}567 / 15${NBSP}000 tegn`);
  });

  it("leaves out the limit while it is unknown", () => {
    expect(formatCharCount(0, null)).toBe("0 tegn");
    expect(formatCharCount(1000, null)).toBe(`1${NBSP}000 tegn`);
  });
});

describe("message texts", () => {
  it("contain no exclamation marks", () => {
    const texts = Object.values(messages).flatMap((value) => {
      if (typeof value === "string") return [value];
      if (Array.isArray(value)) return value.flatMap((item) => Object.values(item) as string[]);
      return [];
    });
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) expect(text).not.toContain("!");
  });

  it("use the exact story wording for the key texts", () => {
    expect(messages.PRIVACY_NOTICE).toBe(
      "CV-en din sendes til Claude for analyse. Appen lagrer den ikke.",
    );
    expect(messages.TEXT_TOO_LONG).toBe("Teksten er for lang");
    expect(messages.INTRO_HEADLINE).toBe("Se hvor godt CV-en din treffer akkurat denne annonsen.");
    expect(messages.PRINCIPLES.map((p) => p.title)).toEqual([
      "Ett steg om gangen.",
      "Sitater som bevis.",
      "Aldri finn på erfaring.",
      "Det positive først.",
    ]);
  });
});
