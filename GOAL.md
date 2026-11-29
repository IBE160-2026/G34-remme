# Mål: Bygg epic 1 og epic 2

Implementer epic 1 og epic 2 i G34-remme i henhold til `sprint-status.yaml`.

## Arbeidsflyt

- Behandle én story om gangen, og kjør hver story i sin egen subagent med `bmad-build-auto`.
- Start story 1.1 på nytt.
- Bruk én gren og én PR per epic: `epic/1` basert på `main`, og `epic/2` basert på `epic/1`. PR-en for `epic/2` går mot `epic/1`, så den bare viser endringene i epic 2. Merge `epic/1` først.
- Push automatisk. Opprett PR-ene, men ikke merge dem.
- Stopp når epic 2 er ferdig. Ikke start epic 3.
- Samlet kostnad for ekte Claude-kall må ikke overstige 1,20 USD.
- Logg hver arbeidsøkt i en sesjonslogg.
- For stories som endrer frontend (1.4–1.8): etter verifiseringen starter agenten appen i demomodus (backend og frontend). Med et kort Playwright-skript går den gjennom det storyen har bygd, tar et skjermbilde og sjekker at konsollen ikke har feil. Skriptet legges i scratch-mappa, ikke i repoet. Fra story 1.9 er e2e-testene (`npx playwright test`) en del av verifiseringen i alle senere stories.

## Manuelle steg

List opp gjenstående manuelle steg når arbeidet er ferdig, inkludert gjennomgang og eventuell merging av PR-ene (`epic/1` først, deretter `epic/2`).
