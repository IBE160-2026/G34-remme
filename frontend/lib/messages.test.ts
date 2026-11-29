import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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

describe("overview texts", () => {
  const counts = (must: number, should: number, total: number) => ({ must, should, total });

  it("format percent and points", () => {
    expect(messages.formatPercent(63)).toBe(`63${NBSP}%`);
    expect(messages.formatPoints(6.5)).toBe("6,5");
    expect(messages.formatPoints(11)).toBe("11");
    expect(messages.formatPointsLine(6.5, 11)).toBe("6,5 av 11 poeng");
  });

  it("formats the FR-8 lede in plural and singular", () => {
    expect(messages.formatPotential(2, 73)).toBe(
      `Fikser du de 2 delvis truffede kravene, kan du nå 73${NBSP}%.`,
    );
    expect(messages.formatPotential(1, 80)).toBe(
      `Fikser du det delvis truffede kravet, kan du nå 80${NBSP}%.`,
    );
  });

  it("formats the distribution rows", () => {
    expect(messages.formatDistribution("met", counts(3, 1, 4))).toBe(
      "Dette er bra – 4 krav truffet · 3 må-krav, 1 bør-krav",
    );
    expect(messages.formatDistribution("partial", counts(1, 1, 2))).toBe(
      "Dette kan bli tydeligere – 2 krav delvis truffet · 1 må-krav, 1 bør-krav",
    );
    expect(messages.formatDistribution("missing", counts(0, 2, 2))).toBe(
      "Dette mangler – 2 krav mangler · 2 bør-krav",
    );
    expect(messages.formatDistribution("met", counts(0, 0, 0))).toBe(
      "Dette er bra – 0 krav truffet",
    );
    expect(messages.formatDistribution("missing", counts(0, 2, 2), 1)).toBe(
      "Dette mangler – 2 krav mangler · 2 bør-krav · 1 nedgradert av sitatkontrollen",
    );
    expect(messages.formatDistribution("met", counts(1, 0, 1), 1)).toBe(
      "Dette er bra – 1 krav truffet · 1 må-krav",
    );
  });

  it("contain no exclamation marks or emoji", () => {
    const texts = [
      messages.TOC_LABEL,
      messages.TOC_OVERVIEW,
      ...Object.values(messages.STATUS_LABELS),
      messages.MATCH_SCORE_AGAINST,
      messages.DISTRIBUTION_HEADING,
      messages.NEXT_GOOD,
      messages.STEP_PROGRESS_1,
      messages.SIDENOTE_SCORE_TITLE,
      messages.SIDENOTE_SCORE_TEXT,
      messages.SIDENOTE_QUOTES_TITLE,
      messages.QUOTES_ALL_FOUND,
      messages.DEMO_MARGIN_LINE,
      messages.formatPotential(2, 73),
      messages.formatDistribution("missing", counts(1, 1, 2), 1),
    ];
    for (const text of texts) {
      expect(text).not.toContain("!");
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe("step texts", () => {
  it("use the exact wording", () => {
    expect(messages.STEP_HEADINGS).toEqual({
      met: "Dette er bra.",
      partial: "Dette kan bli tydeligere.",
      missing: "Dette mangler.",
    });
    expect(messages.STEP_LEDES).toEqual({
      met: "Sitatene viser hvor i CV-en det står, ordrett.",
      partial: "Erfaringen finnes, men er ikke formulert tydelig opp mot kravet.",
      missing:
        "Her fant appen ikke belegg i CV-en. Den foreslår aldri å legge til erfaring du ikke har.",
    });
    expect(messages.STEP_EMPTY).toBe("Ingen krav i dette trinnet.");
    expect(messages.TYPE_LABELS).toEqual({ must: "Må-krav", should: "Bør-krav" });
    expect(messages.STATUS_WORDS).toEqual({
      met: "Truffet",
      partial: "Delvis truffet",
      missing: "Mangler",
    });
    expect(messages.QUOTE_LABEL).toBe("Sitat fra CV-en");
    expect(messages.HINT_LABEL).toBe("Forbedringshint");
    expect(messages.DOWNGRADED_HINT).toBe("Fant ikke belegg i CV-en for dette kravet");
    expect(messages.PREV_OVERVIEW).toBe("Forrige: Oversikt");
    expect(messages.NEXT_PARTIAL).toBe("Neste: Dette kan bli tydeligere");
    expect(messages.PREV_GOOD).toBe("Forrige: Dette er bra");
    expect(messages.NEXT_MISSING).toBe("Neste: Dette mangler");
    expect(messages.PREV_PARTIAL).toBe("Forrige: Dette kan bli tydeligere");
    expect(messages.BACK_TO_OVERVIEW).toBe("Tilbake til oversikten");
    expect(messages.EDIT_CV_OR_AD).toBe("Endre CV eller annonse");
    expect(messages.CLOSING_HEADING).toBe("Ferdig med gjennomgangen.");
    expect(messages.CLOSING_TEXT).toBe(
      "Rediger CV-en i ditt eget verktøy, og lim den inn på nytt med «Endre CV eller annonse». Annonsen står der fortsatt så lenge fanen er åpen.",
    );
    expect(messages.SHOW_ALL).toBe("Vis alt på én side");
    expect(messages.SHOW_ONE).toBe("Vis ett trinn om gangen");
  });

  it("format the step progress", () => {
    expect(messages.formatStepProgress(1)).toBe("Trinn 1 av 4");
    expect(messages.formatStepProgress(4)).toBe("Trinn 4 av 4");
    expect(messages.STEP_PROGRESS_1).toBe(messages.formatStepProgress(1));
  });

  it("contain no exclamation marks or emoji", () => {
    const texts = [
      ...Object.values(messages.STEP_HEADINGS),
      ...Object.values(messages.STEP_LEDES),
      messages.STEP_EMPTY,
      ...Object.values(messages.TYPE_LABELS),
      ...Object.values(messages.STATUS_WORDS),
      messages.QUOTE_LABEL,
      messages.HINT_LABEL,
      messages.DOWNGRADED_HINT,
      messages.PREV_OVERVIEW,
      messages.NEXT_PARTIAL,
      messages.PREV_GOOD,
      messages.NEXT_MISSING,
      messages.PREV_PARTIAL,
      messages.BACK_TO_OVERVIEW,
      messages.EDIT_CV_OR_AD,
      messages.CLOSING_HEADING,
      messages.CLOSING_TEXT,
      messages.SHOW_ALL,
      messages.SHOW_ONE,
      messages.formatStepProgress(3),
    ];
    for (const text of texts) {
      expect(text).not.toContain("!");
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe("good-match texts", () => {
  it("use the exact wording", () => {
    expect(messages.GOOD_MATCH_QUESTION).toBe("Godt treff, klar til å søke?");
    expect(messages.GOOD_MATCH_YES).toBe("Ja");
    expect(messages.GOOD_MATCH_NO).toBe("Nei");
    expect(messages.NEW_AD).toBe("Analyser ny annonse");
    expect(messages.CV_KEPT).toBe("CV-en er beholdt");
  });

  it("contain no exclamation marks or emoji", () => {
    for (const text of [
      messages.GOOD_MATCH_QUESTION,
      messages.GOOD_MATCH_YES,
      messages.GOOD_MATCH_NO,
      messages.NEW_AD,
      messages.CV_KEPT,
    ]) {
      expect(text).not.toContain("!");
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe("formatStepPrefix", () => {
  it("prefixes the stepper item with its number", () => {
    expect(messages.formatStepPrefix(1)).toBe("Steg 1: ");
    expect(messages.formatStepPrefix(3)).toBe("Steg 3: ");
  });
});

/** Sample arguments for every exported function; a new formatter must be added here. */
const SAMPLE_ARGS: Record<string, unknown[][]> = {
  formatCharCount: [
    [357, 15000],
    [0, null],
  ],
  formatScore: [[63]],
  formatPercent: [[75]],
  formatPoints: [[7.5]],
  formatPointsLine: [[7.5, 12]],
  formatPotential: [
    [1, 80],
    [2, 75],
  ],
  formatQuote: [["sitat"]],
  formatDistribution: [
    ["met", { must: 2, should: 1, total: 3 }],
    ["partial", { must: 0, should: 0, total: 0 }],
    ["missing", { must: 1, should: 2, total: 3 }, 1],
  ],
  formatStepProgress: [[1], [4]],
  formatStepPrefix: [[1], [3]],
};

const EMOJI = /\p{Extended_Pictographic}/u;

function collectTexts(value: unknown, name: string): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    const samples = SAMPLE_ARGS[name];
    if (samples === undefined) throw new Error(`No sample arguments for ${name}`);
    return samples.flatMap((args) =>
      collectTexts((value as (...a: unknown[]) => unknown)(...args), name),
    );
  }
  if (Array.isArray(value)) return value.flatMap((item) => collectTexts(item, name));
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap((item) => collectTexts(item, name));
  }
  return [];
}

describe("every export of lib/messages", () => {
  it("has no exclamation mark and no emoji", () => {
    const texts = Object.entries(messages).flatMap(([name, value]) => collectTexts(value, name));
    expect(texts.length).toBeGreaterThan(80);
    for (const text of texts) {
      expect(text).not.toContain("!");
      expect(text).not.toMatch(EMOJI);
    }
  });

  it("has no emoji anywhere in the source file", () => {
    const source = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "messages.ts"),
      "utf8",
    );
    expect(source.length).toBeGreaterThan(1000);
    expect(source).not.toMatch(EMOJI);
  });
});
