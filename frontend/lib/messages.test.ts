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

describe("analysis texts", () => {
  it("use the exact wording, with U+2026, U+2013 and U+2190", () => {
    expect(messages.ANALYSING).toBe("Analyserer …");
    expect(messages.BACK_TO_INPUT).toBe("← Endre CV eller annonse");
    expect(messages.OUTCOME_MESSAGES).toEqual({
      no_requirements: "Ingen krav funnet, har du husket annonsen?",
      demo_requires_key: "Ekte analyse krever API-nøkkel – se README",
      text_too_long: "Teksten er for lang",
      analysis_failed: "Klarte ikke å analysere, prøv igjen",
      empty_input: "Klarte ikke å analysere, prøv igjen",
    });
    expect(messages.OUTCOME_MESSAGES.text_too_long).toBe(messages.TEXT_TOO_LONG);
  });

  it("contain no exclamation marks or emoji", () => {
    const texts = [
      messages.ANALYSING,
      messages.BACK_TO_INPUT,
      ...Object.values(messages.OUTCOME_MESSAGES),
      messages.formatScore(59),
    ];
    for (const text of texts) {
      expect(text).not.toContain("!");
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it("formats the score with a no-break space before the percent sign", () => {
    expect(messages.formatScore(59)).toBe(`Du er på 59${NBSP}%.`);
    expect(messages.formatScore(100)).toBe(`Du er på 100${NBSP}%.`);
  });
});
