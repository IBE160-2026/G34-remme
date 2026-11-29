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
