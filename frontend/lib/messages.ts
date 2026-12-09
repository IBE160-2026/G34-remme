// All Norwegian user-facing text lives here.

import type { components } from "@/lib/api/types.gen";

export const README_URL = "https://github.com/IBE160-2026/G34-remme#readme";

export const APP_NAME = "CV & Jobb applikasjonsassistent";

export const DEMO_BANNER_TEXT = "Demomodus – ingen API-nøkkel funnet";
export const DEMO_BANNER_LINK_TEXT = "Slik legger du inn nøkkelen (README)";

// Header and footer
export const APP_NAME_SHORT = "CV & Jobb";
export const APP_NAME_SUFFIX = "applikasjonsassistent";
export const HEADER_NO_LOGIN = "Ingen innlogging";
export const FOOTER_TEXT =
  "Laget av gruppe G34, IBE160 · Ingen innlogging. CV og annonse lagres ikke.";

// Presentation column
export const INTRO_HEADLINE = "Se hvor godt CV-en din treffer akkurat denne annonsen.";
export const INTRO_LEDE =
  "Lim inn CV-en din og én trainee-annonse. Du får en match-score og en rolig gjennomgang av kravene, ett trinn om gangen.";

export type Principle = { title: string; description: string };

export const PRINCIPLES: readonly Principle[] = [
  {
    title: "Ett steg om gangen.",
    description:
      "Først CV-en, så annonsen, så analysen. Ferdige steg slås sammen, og «Endre» åpner dem igjen.",
  },
  {
    title: "Sitater som bevis.",
    description:
      "Hvert treff viser ordrett hvor i CV-en det står. Koden sjekker sitatet før du får se det.",
  },
  {
    title: "Aldri finn på erfaring.",
    description:
      "Hintene peker bare på det du allerede har skrevet. Appen skriver ingen setninger for deg.",
  },
  {
    title: "Det positive først.",
    description:
      "Gjennomgangen viser hva som er bra, før det som kan bli tydeligere, og til slutt det som mangler.",
  },
];

// Wizard
export const WIZARD_LABEL = "Lim inn CV og annonse";
export const STEPPER_LABEL = "Steg";

/** «Steg 3: », the visually hidden prefix that gives each stepper item a unique name. */
export function formatStepPrefix(n: number): string {
  return `Steg ${n}: `;
}

export const STEP_CV = "CV";
export const STEP_ANNONSE = "Annonse";
export const STEP_ANALYSER = "Analyser";
export const FIELD_LABEL_CV = "Lim inn CV her:";
export const FIELD_LABEL_ANNONSE = "Lim inn annonse her:";
export const NEXT_ANNONSE = "Neste: Annonse";
export const NEXT_ANALYSER = "Neste: Analyser";
export const NEXT_HELP = "Teksten blir stående når du går videre.";
export const UPCOMING_ANNONSE = "Neste steg: én stillingsannonse.";
export const EDIT = "Endre";
export const ONE_PER_ANALYSIS = "Bare en CV og en annonse per analyse";
export const PRIVACY_NOTICE = "CV-en din sendes til Claude for analyse. Appen lagrer den ikke.";
export const ANALYSE = "Analyser";
export const ANALYSE_HELP = "«Analyser» blir aktiv når både CV og annonse er limt inn.";
export const TEXT_TOO_LONG = "Teksten er for lang";
export const USE_EXAMPLE = "Bruk eksempel";
export const USE_EXAMPLE_HELP = "Ingen nøkkel? Se hele flyten med ferdige eksempeldata.";
export const EXAMPLE_BADGE = "Eksempeldata";

/** No-break space (U+00A0), written as a char code so it stays visible in the source. */
export const NBSP = String.fromCharCode(0xa0);

/** Groups thousands with a no-break space (U+00A0), deterministically and without Intl. */
function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** «357 / 15 000 tegn», or «357 tegn» while the limit is unknown. */
export function formatCharCount(n: number, max: number | null): string {
  return max === null
    ? `${groupThousands(n)} tegn`
    : `${groupThousands(n)} / ${groupThousands(max)} tegn`;
}

// Analysis and outcomes
export const ANALYSING = "Analyserer …";
export const BACK_TO_INPUT = "← Endre CV eller annonse";
export const NO_REQUIREMENTS = "Ingen krav funnet, har du husket annonsen?";
export const DEMO_REQUIRES_KEY = "Ekte analyse krever API-nøkkel – se README";
export const ANALYSIS_FAILED = "Klarte ikke å analysere, prøv igjen";
/** When `/api/status` fails: without the limit, «Analyser» cannot be enabled. */
export const BACKEND_UNAVAILABLE = "Fant ikke backenden. Start den og last siden på nytt.";

/** Every outcome except `result`, as sent by `POST /api/analyze`. */
export type MessageOutcome = components["schemas"]["MessageResponse"]["outcome"];

export const OUTCOME_MESSAGES: Record<MessageOutcome, string> = {
  no_requirements: NO_REQUIREMENTS,
  demo_requires_key: DEMO_REQUIRES_KEY,
  text_too_long: TEXT_TOO_LONG,
  analysis_failed: ANALYSIS_FAILED,
  empty_input: ANALYSIS_FAILED,
};

/** «Du er på 59 %.», with a no-break space before the percent sign. */
export function formatScore(n: number): string {
  return `Du er på ${n}${NBSP}%.`;
}

// Result overview
type Requirement = components["schemas"]["Requirement"];
type StatusCounts = components["schemas"]["StatusCountsOut"];
export type RequirementStatus = Requirement["status"];
export type RequirementType = Requirement["type"];

export const TOC_LABEL = "Gjennomgang";
export const TOC_OVERVIEW = "Oversikt";
export const STATUS_LABELS: Record<RequirementStatus, string> = {
  met: "Dette er bra",
  partial: "Dette kan bli tydeligere",
  missing: "Dette mangler",
};
export const MATCH_SCORE_AGAINST = "Match-score mot annonsen du limte inn.";
export const DISTRIBUTION_HEADING = "Slik fordeler kravene seg";
export const NEXT_GOOD = "Neste: Dette er bra";

// Good match (shown only when the backend sets `show_good_match`)
export const GOOD_MATCH_QUESTION = "Godt treff, klar til å søke?";
export const GOOD_MATCH_YES = "Ja";
export const GOOD_MATCH_NO = "Nei";
export const NEW_AD = "Analyser ny annonse";
export const CV_KEPT = "CV-en er beholdt";

export const STEP_PROGRESS_1 = formatStepProgress(1);
export const SIDENOTE_SCORE_TITLE = "Slik er scoren regnet";
export const SIDENOTE_SCORE_TEXT =
  "Må-krav gir 2 poeng truffet, 1 delvis og 0 mangler. Bør-krav gir 1, 0,5 og 0. Scoren er oppnådde poeng delt på maks poeng, avrundet til nærmeste hele prosent. Koden regner scoren etter sitatkontrollen, ikke språkmodellen.";
export const SIDENOTE_QUOTES_TITLE = "Sitatkontrollen";
export const QUOTES_ALL_FOUND = "Alle sitatene fantes ordrett i CV-en.";
export const DEMO_MARGIN_LINE = "EKSEMPELDATA · IKKE DIN EGEN TEKST";

/** «63 %», with a no-break space before the percent sign. */
export function formatPercent(n: number): string {
  return `${n}${NBSP}%`;
}

/** Points with a decimal comma: 6.5 → «6,5», 11 → «11». */
export function formatPoints(n: number): string {
  return String(n).replace(".", ",");
}

/** «6,5 av 11 poeng». */
export function formatPointsLine(achieved: number, max: number): string {
  return `${formatPoints(achieved)} av ${formatPoints(max)} poeng`;
}

/** The FR-8 lede: n is `counts.partial.total`, y the potential score. */
export function formatPotential(n: number, y: number): string {
  return n === 1
    ? `Fikser du det delvis truffede kravet, kan du nå ${formatPercent(y)}.`
    : `Fikser du de ${n} delvis truffede kravene, kan du nå ${formatPercent(y)}.`;
}

/** ««quote»», with Norwegian guillemets. */
export function formatQuote(text: string): string {
  return `«${text}»`;
}

const DISTRIBUTION_VERBS: Record<RequirementStatus, string> = {
  met: "truffet",
  partial: "delvis truffet",
  missing: "mangler",
};

/**
 * «Dette er bra – 4 krav truffet · 3 må-krav, 1 bør-krav». The type part lists only non-zero
 * counts and is left out when the total is 0. `downgraded` (only used for `missing`) adds
 * « · N nedgradert av sitatkontrollen» when it is above 0.
 */
export function formatDistribution(
  status: RequirementStatus,
  counts: StatusCounts,
  downgraded = 0,
): string {
  let text = `${STATUS_LABELS[status]} – ${counts.total} krav ${DISTRIBUTION_VERBS[status]}`;
  const types: string[] = [];
  if (counts.must > 0) types.push(`${counts.must} må-krav`);
  if (counts.should > 0) types.push(`${counts.should} bør-krav`);
  if (counts.total > 0 && types.length > 0) text += ` · ${types.join(", ")}`;
  if (status === "missing" && downgraded > 0) {
    text += ` · ${downgraded} nedgradert av sitatkontrollen`;
  }
  return text;
}

/** «Trinn N av 4». */
export function formatStepProgress(n: number): string {
  return `Trinn ${n} av 4`;
}

// Steps 2–4
export const STEP_HEADINGS: Record<RequirementStatus, string> = {
  met: "Dette er bra.",
  partial: "Dette kan bli tydeligere.",
  missing: "Dette mangler.",
};
export const STEP_LEDES: Record<RequirementStatus, string> = {
  met: "Sitatene viser hvor i CV-en det står, ordrett.",
  partial: "Erfaringen finnes, men er ikke formulert tydelig opp mot kravet.",
  missing:
    "Her fant appen ikke belegg i CV-en. Den foreslår aldri å legge til erfaring du ikke har.",
};
export const STEP_EMPTY = "Ingen krav i dette trinnet.";
export const TYPE_LABELS: Record<RequirementType, string> = {
  must: "Må-krav",
  should: "Bør-krav",
};
export const STATUS_WORDS: Record<RequirementStatus, string> = {
  met: "Truffet",
  partial: "Delvis truffet",
  missing: "Mangler",
};
export const QUOTE_LABEL = "Sitat fra CV-en";
export const HINT_LABEL = "Forbedringshint";
export const DOWNGRADED_HINT = "Fant ikke belegg i CV-en for dette kravet";
export const PREV_OVERVIEW = "Forrige: Oversikt";
export const NEXT_PARTIAL = "Neste: Dette kan bli tydeligere";
export const PREV_GOOD = "Forrige: Dette er bra";
export const NEXT_MISSING = "Neste: Dette mangler";
export const PREV_PARTIAL = "Forrige: Dette kan bli tydeligere";
export const BACK_TO_OVERVIEW = "Tilbake til oversikten";
export const EDIT_CV_OR_AD = "Endre CV eller annonse";
export const CLOSING_HEADING = "Ferdig med gjennomgangen.";
export const CLOSING_TEXT =
  "Rediger CV-en i ditt eget verktøy, og lim den inn på nytt med «Endre CV eller annonse». Annonsen står der fortsatt så lenge fanen er åpen.";
export const SHOW_ALL = "Vis alt på én side";
export const SHOW_ONE = "Vis ett trinn om gangen";
