# Story 2.1: Claude-tilkoblingen

## 2026-11-30 kl. 00:04 — Yvonne

### Oppgave
Story 2.1 skulle kjøres autonomt med `bmad-build-auto` på grenen `epic/2`. `UnconfiguredExtractor` skulle byttes ut med en ekte `AnthropicExtractor` med strukturert output og feilhåndtering. Modellnavnet skulle med i loggen også ved feil, og `output_format` skulle sjekkes mot `output_config.format` i SDK 2.9.0.

### Plan
- Epic 2-konteksten ble satt sammen fra planleggingsdokumentene (`.docs/implementation-artifacts/epic-2-context.md`).
- Spec: [spec-2-1-claude-tilkoblingen-med-strukturert-output-og-feilhandtering.md](../../.docs/implementation-artifacts/spec-2-1-claude-tilkoblingen-med-strukturert-output-og-feilhandtering.md)
- En subagent implementerte, fire reviewere gikk gjennom endringen, og funnene ble rettet eller utsatt.

### Resultat
- Commit `9b99db9dde73b3a86839d762d7ef1ef385772bc9` på `epic/2` (ikke pushet).
- Ny `backend/app/llm/anthropic_adapter.py`: ett `beta.messages.parse`-kall slik AD-8 beskriver, uten retry. Alle feil blir én av grunnene timeout, api_error, refusal, stop_reason eller invalid.
- Ny `backend/app/llm/prompt.py` med første versjon av systemprompten.
- Ekte modus kobles inn i `main.py`.
- `ExtractionFailed` har fått feltet `model`, så feilloggen viser modellnavnet.
- `unconfigured.py` er slettet.
- Import-linter: bare kanten `app.main -> app.llm.anthropic_adapter` er unntatt (`ignore_imports`).
- SDK-sjekk: 2.9.0 slår `output_format` sammen med `output_config.format` og feiler bare når begge er satt. AD-8-kallet beholdes.
- Verifisert:
  - pytest: 343 bestått.
  - ruff og lint-imports er rene.
  - API-kontrakten er uendret.
  - Frontend: lint, prettier, tsc, vitest (216) og build er rene.
  - Playwright: 22 bestått.
- Ekte Claude-kall med de fiktive eksempeltekstene:
  - Gyldig nøkkel: ett kall med claude-opus-5-5, 2202 tokens inn og 1140 ut, ca. 0,032 USD.
  - Ugyldig nøkkel: ett kall, ingen tokens (null).
- Lukket i issues.md: «Ekte modus gir analysis_failed …» og «Story 2.1: vurder å logge modellnavnet …».

### Åpne punkter
- SDK-en validerer JSON inne i `parse()`. Svar som stopper på `max_tokens` eller er en refusal, logges derfor som `invalid` uten tokens (story 2.4).
- `timeout=60.0` gjelder per fase, ikke som totalfrist (story 2.3).
- Det er uavklart om usage på toppnivå tar med tokens fra en avvist fallback-hop. Må avklares før story 2.4.
- Ekte modus er ikke åpnet manuelt i nettleseren (uten demobanner og «Eksempeldata»).
- Oppfølgingsreview anbefales: valget av siste tekstblokk og mappingen av `AnthropicError` er bare testet med fakes.

## 2026-11-30 kl. 00:14 — Yvonne

### Oppgave
Oppfølgingsreview av story 2.1 med `bmad-build-auto`, siden forrige runde anbefalte det. Fokuset var valget av siste tekstblokk og mappingen av `AnthropicError`, som bare var testet med fakes. Ingen ekte Claude-kall (grense 0 USD).

### Plan
- Specen hadde status `done`, så workflowen kjørte en ny review-runde med fire reviewere (blind, edge case, verification gap, intent).
- Spec: [spec-2-1-claude-tilkoblingen-med-strukturert-output-og-feilhandtering.md](../../.docs/implementation-artifacts/spec-2-1-claude-tilkoblingen-med-strukturert-output-og-feilhandtering.md) (triagelogg «Review pass (follow-up)»).

### Resultat
- Commit `3eb61b1e50dbfb12bff791a13a298a7410ef8f2b` på `epic/2` (ikke pushet). Specen har status `done`, og ny oppfølgingsreview anbefales ikke.
- Offline-sjekk med ekte SDK 2.9.0-objekter: `parse()` validerer hver tekstblokk. Fallback fungerer bare når den avviste modellen ikke la igjen tekst. Ikke-JSON-tekst fra den avviste modellen gir `invalid`.
- Testene kjører nå en ekte `BetaMessage` gjennom SDK-ens `parse_beta_response` (fake-klienten i `conftest.py`). Nye tester dekker happy path, svar etter fallback-blokk, avvist tekst → invalid, og at siste blokk vinner.
- Mappingen av `AnthropicError` var allerede testet med ekte SDK-unntaksklasser. Den overflødige `except anthropic.APIError` er fjernet.
- Memlogen har fått en beslutning om `ExtractionFailed(..., model=None)`, og `epic-2-context.md` er oppdatert. Prompttest for regelen om instruksjoner i CV/annonse.
- Funn: 34 (5 rettet, resten utsatt eller avvist med begrunnelse i specen).
- Verifisert:
  - pytest: 347 bestått.
  - ruff og lint-imports er rene.
  - API-kontrakten er uendret.
  - Frontend: lint, prettier, tsc, vitest (216) og build er rene.
  - Playwright: 22 bestått.
  - Portene 3000/8000 er ledige etterpå.
- Lukket i issues.md: «Oppfølgingsreview: siste-tekstblokk-valget …».

### Åpne punkter
- Fallback der den avviste modellen la igjen ikke-JSON-tekst, gir `invalid`. Uavklart om det skjer i praksis. Avklares med ett ekte fallback-svar; en fiks krever et annet kall enn AD-8 (`with_raw_response`).
- Ved `ValidationError` fra SDK-en logges den konfigurerte modellen, ikke fallback-modellen som svarte, og ingen tokens (story 2.4).
- Promptregelen «Never give numbers …» kan få modellen til å fjerne tall som hører til kravet («5 års erfaring»). Sjekkes i story 2.2.
