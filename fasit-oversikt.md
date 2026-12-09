# Fasit for testsettet – til gjennomlesing

Generert fra `backend/testset/fasit.json` med `backend/scripts/lag_fasit_oversikt.py`. Fasiten er kilden: endre den, og kjør skriptet på nytt.

## CV-ene

- **C1** (cv-1-maskiningenior.txt, no): Norsk maskiningeniør (MSc ferdig juni 2027), sterk mot Glamox.
- **C2** (cv-2-sykepleier.txt, no): Norsk sykepleierstudent i siste år med butikkjobb i bil- og dekkbutikk, sterk mot St. Olavs og thansen.
- **C3** (cv-3-project-finance-en.txt, en): Engelsk prosjektøkonom med ingeniørbakgrunn og norsk på B1, sterk mot GE HealthCare, uten førerkort.

## Prinsipper fasiten følger

- Typen følger appens regel (backend/app/llm/prompt.py): «krav», «må», «nødvendig», «vi forventer», «required», «must», «we expect» gir must; «ønskelig», «en fordel», «gjerne», «et pluss», «an advantage» gir should; ellers should. Et enten-eller-krav er ett krav.
- Statusene er appens: met = CV-en dekker kravet tydelig; partial = CV-en nevner noe beslektet uten å dekke kravet helt; missing = CV-en nevner ingenting beslektet. Et må-krav uten belegg er aldri met.
- Personlige egenskaper: met når CV-en sier egenskapen med ord eller klart synonym; partial når bare en handling eller erfaring peker mot den; missing ellers.
- Sammensatte krav (flere deler i ett krav): met når CV-en dekker hoveddelen tydelig (de fleste delene); partial når bare én del er dekket.
- «Personlig egnethet» er partial for alle CV-er: profilen er beslektet, men egnethet avgjøres ikke av CV-en. Aldri met.
- Utdanning: riktig fag = met; beslektet fag (ingeniør, men ikke det nevnte) = partial; urelatert fag = missing.
- Språk: morsmål eller flytende = met; B1 eller «gode muntlige ferdigheter» = partial; ikke nevnt = missing.
- Fødselsdato i CV-en dekker «over 18 år».

## A1 Glamox (Trainee i Molderegionen, TiM) – Product Development Trainee (no)

Kilde: https://moldenaeringsforum.teamtailor.com/jobs/8702222-product-development-trainee  
Merknad: Ingen må-ord i annonsen: alle krav er should. «Arbeidssted: Molde» og oppgavelisten er ikke krav. SolidWorks står i parentes, men er eget krav fordi det har «er en fordel».

| ID | Type | Krav | C1 | C2 | C3 |
|---|---|---|---|---|---|
| A1-01 | bør | Nyutdannet ingeniør i maskinteknikk (BSc eller MSc), ferdig senest sommeren 2027 | ✅ truffet | ❌ mangler | 🟡 delvis |
| A1-02 | bør | Motivert for å skape bærekraftige, kvalitetsrike og brukersentrerte produkter | 🟡 delvis | ❌ mangler | ❌ mangler |
| A1-03 | bør | Praktisk og løsningsorientert tankesett, hands-on og sterkt detaljfokus | ✅ truffet | 🟡 delvis | ❌ mangler |
| A1-04 | bør | Gode kommunikasjonsevner og sterk lagånd | ✅ truffet | ✅ truffet | 🟡 delvis |
| A1-05 | bør | Selvdreven og nysgjerrig | ❌ mangler | 🟡 delvis | ✅ truffet |
| A1-06 | bør | Erfaring fra studentprosjekter, praksisopphold eller studentlag (f.eks. Formula Student) | ✅ truffet | ✅ truffet | ✅ truffet |
| A1-07 | bør | Fordypning i produktutvikling eller mekanisk konstruksjon | ✅ truffet | ❌ mangler | ❌ mangler |
| A1-08 | bør | Kunnskap om beregninger i teknisk mekanikk og maskinelementer, og toleranseanalyse | ✅ truffet | ❌ mangler | 🟡 delvis |
| A1-09 | bør | Erfaring med 3D CAD-modellering og teknisk 2D-tegning | ✅ truffet | ❌ mangler | 🟡 delvis |
| A1-10 | bør | Kompetanse i SolidWorks | ✅ truffet | ❌ mangler | 🟡 delvis |
| A1-11 | bør | Kunnskap om materialer og produksjonsmetoder (plast, aluminium) | ✅ truffet | ❌ mangler | 🟡 delvis |
| A1-12 | bør | Behersker norsk og engelsk flytende, skriftlig og muntlig | ✅ truffet | 🟡 delvis | 🟡 delvis |

Ikke regnet som krav: Dine ansvarsområder og oppgaver inkluderer (oppgaver, ikke krav); Arbeidssted: Molde

Begrunnelser:

- **A1-02 / C1:** Bærekraft bare indirekte, via masteroppgaven i resirkulert aluminium.
- **A1-05 / C1:** CV-en sier ingenting om selvdreven eller nysgjerrig (prinsipp om egenskaper).
- **A1-03 / C2:** Dekkomlegging og montering er hands-on, men egenskapen er ikke sagt.
- **A1-05 / C2:** «lærevillig» ligner nysgjerrig; selvdreven er ikke sagt.
- **A1-06 / C2:** Kravet nevner praksisopphold uten fag; sykepleiepraksis dekker ordlyden (kan også vurderes partial).
- **A1-12 / C2:** Engelsk bare «gode muntlige ferdigheter».
- **A1-01 / C3:** Ingeniør i industriell økonomi, ikke maskinteknikk (beslektet fag).
- **A1-04 / C3:** Samarbeid på tvers av fag, men kommunikasjon og lagånd er ikke sagt.
- **A1-05 / C3:** «Curious» og «works well on my own».
- **A1-06 / C3:** Praksis som project controller intern.
- **A1-08 / C3:** «engineering mechanics», men ikke maskinelementer eller toleranseanalyse.
- **A1-09 / C3:** 2D-tegning i AutoCAD, ikke 3D CAD.
- **A1-10 / C3:** Annet CAD-verktøy (AutoCAD) er beslektet.
- **A1-11 / C3:** «production technology», ikke materialer.
- **A1-12 / C3:** Norsk bare B1.

## A2 Romerike Trainee (Lillestrøm kommune m.fl.) – Trainee (no)

Kilde: https://20200101.webcruiter.no/Main/recruit/public/5216186862?&language=&use_position_site_header=0&culture_id=no&url_org=20200101  
Merknad: A2-06 bruker «forutsetning», som ikke står i ordlista, men er must etter Yvonnes vurdering (betyr krav). Egenskapene A2-07–A2-13 innledes med «ser vi etter» og er should, selv om «krav» står i innledningen (det viser til stillingene). Gradskravet står både i teksten og under Kvalifikasjoner og er ett krav.

| ID | Type | Krav | C1 | C2 | C3 |
|---|---|---|---|---|---|
| A2-01 | bør | Bachelor- eller mastergrad i et relevant fagområde (VA, miljø, prosess, bygg, sirkulær/industriell økonomi, bærekraft, klima, energi, naturforvaltning) | 🟡 delvis | 🟡 delvis | ✅ truffet |
| A2-02 | bør | Interesse for VA, klima, overvann, bærekraft, avfall og sirkulærøkonomi, KI, hydraulisk modellering, prosjektledelse eller prosjektering av VA-anlegg | 🟡 delvis | ❌ mangler | ✅ truffet |
| A2-04 | bør | Nyutdannet eller i starten av karrieren, med maks to års relevant arbeidserfaring | ✅ truffet | ✅ truffet | ✅ truffet |
| A2-05 | **må** | God muntlig og skriftlig fremstillingsevne på norsk | ✅ truffet | ✅ truffet | 🟡 delvis |
| A2-06 | **må** | Førerkort klasse B | ✅ truffet | ✅ truffet | ❌ mangler |
| A2-07 | bør | Gode samarbeids- og kommunikasjonsevner | ✅ truffet | ✅ truffet | 🟡 delvis |
| A2-08 | bør | Initiativrik | ❌ mangler | ❌ mangler | ❌ mangler |
| A2-09 | bør | Evne til å tenke helhetlig | ❌ mangler | ❌ mangler | ❌ mangler |
| A2-10 | bør | Kreativ og tenker ut av boksen | 🟡 delvis | ❌ mangler | ❌ mangler |
| A2-11 | bør | Nysgjerrig og tør å stille spørsmål | ❌ mangler | 🟡 delvis | ✅ truffet |
| A2-12 | bør | God gjennomføringsevne | 🟡 delvis | ❌ mangler | ❌ mangler |
| A2-13 | bør | Personlig egnethet | 🟡 delvis | 🟡 delvis | 🟡 delvis |

Ikke regnet som krav: Vitnemål og attester lastes opp i rekrutteringsportalen (søknadsrutine); Har du utdanning fra utlandet legger du ved godkjenning fra HK-dir (søknadsrutine); Dersom du ønsker å reservere deg fra oppføring på offentlig søkerliste, må dette begrunnes (søknadsrutine); Arbeidssted for de enkelte stillingene; Du må derfor kunne regne med varierende reisevei (praktisk informasjon, ikke krav til søkeren; Yvonnes vurdering, tidligere A2-03)

Begrunnelser:

- **A2-01 / C1:** Maskinteknikk er ikke blant eksemplene på relevante fag.
- **A2-02 / C1:** Resirkulert aluminium peker mot bærekraft og sirkulærøkonomi.
- **A2-10 / C1:** Idé fra skisse til prototype peker mot kreativitet.
- **A2-12 / C1:** Fullførte prototyper og testrapport.
- **A2-01 / C2:** Yvonnes vurdering: sykepleie er et beslektet fag, men ikke blant eksemplene; partial, som maskinteknikk for C1.
- **A2-11 / C2:** «lærevillig» ligner, men nysgjerrig og spørsmål er ikke sagt.
- **A2-01 / C3:** Industrial Engineering and Management tilsvarer industriell økonomi.
- **A2-02 / C3:** MSc i prosjektledelse dekker «prosjektledelse» i enten-eller-listen.
- **A2-05 / C3:** Norsk bare B1 (må-krav partial).
- **A2-06 / C3:** Førerkort er ikke nevnt (må-krav mangler).
- **A2-07 / C3:** Samarbeid på tvers av fag, men kommunikasjon er ikke sagt.
- **A2-11 / C3:** «Curious» og «asks for feedback early».

## A3 GE HealthCare – Project Trainee – Project Management (en)

Kilde: https://careers.gehealthcare.com/global/en/job/R4048877/Project-Trainee-Project-Management  
Merknad: Siden viser ikke annonsen lenger (stillingen er besatt); teksten er kopiert av Yvonne. A3-01, A3-02, A3-03, A3-05, A3-06 og A3-07 er must fordi de står under overskriften «Basic Qualifications and Requirements»; SAP/Power BI (A3-04) er should («is an advantage»). A3-01 er ett enten-eller-krav (grad i Finance/Project Management, eller ingeniør/innkjøp med interesse for økonomi).

| ID | Type | Krav | C1 | C2 | C3 |
|---|---|---|---|---|---|
| A3-01 | **må** | Bachelor's or Master's degree in Finance or Project Management, or an Engineering or Procurement/Sourcing background with a clear interest in Finance or cost control | 🟡 delvis | ❌ mangler | ✅ truffet |
| A3-02 | **må** | Recent graduate or early career (up to two years of experience) with a strong interest in project finance and project execution | 🟡 delvis | 🟡 delvis | ✅ truffet |
| A3-03 | **må** | Good Excel skills | 🟡 delvis | ❌ mangler | ✅ truffet |
| A3-04 | bør | Some experience with SAP and/or Power BI | ❌ mangler | ❌ mangler | ✅ truffet |
| A3-05 | **må** | Fluent in Norwegian and English | ✅ truffet | 🟡 delvis | 🟡 delvis |
| A3-06 | **må** | Structured and analytical; works independently while seeking guidance and feedback | 🟡 delvis | 🟡 delvis | ✅ truffet |
| A3-07 | **må** | Curious, eager to learn and comfortable collaborating across disciplines | 🟡 delvis | ✅ truffet | ✅ truffet |

Ikke regnet som krav: This is an onsite role based in Lindesnes; Relocation Assistance No; Essential Responsibilities (oppgaver, ikke krav); We expect all employees to live and breathe our behaviors (forventning til alle ansatte, ikke kvalifikasjon; Yvonnes vurdering, tidligere A3-08)

Begrunnelser:

- **A3-01 / C1:** Ingeniør, men ingen interesse for økonomi eller kostnadskontroll.
- **A3-02 / C1:** Nyutdannet, men ingen interesse for prosjektøkonomi.
- **A3-03 / C1:** «Excel (grunnleggende)».
- **A3-06 / C1:** «Nøye med detaljene» peker mot strukturert.
- **A3-07 / C1:** Samarbeid med folk uten teknisk bakgrunn, men ikke nysgjerrig eller lærevillig.
- **A3-02 / C2:** Nyutdannet, men ingen interesse for prosjektøkonomi.
- **A3-05 / C2:** Norsk morsmål, men engelsk bare muntlig.
- **A3-06 / C2:** «systematisk», men ikke analytisk eller selvstendig.
- **A3-07 / C2:** Lærevillig, tverrfaglige møter og teamarbeider (prinsipp om sammensatte krav).
- **A3-05 / C3:** Norsk bare B1.

## A4 thansen – Butikksjef trainee (no)

Kilde: https://jobb.thansen.no/jobb/?job=butikksjef-traineetiller  
Merknad: A4-03 sier «ikke noe krav» og er should. A4-05 står under «Ønskede kvalifikasjoner» og er should. Bare A4-07 har «må».

| ID | Type | Krav | C1 | C2 | C3 |
|---|---|---|---|---|---|
| A4-01 | bør | Servicemenneske som gjør alt for at kunden skal bli fornøyd | 🟡 delvis | 🟡 delvis | 🟡 delvis |
| A4-02 | bør | Interesse for biler, mc eller andre av thansens produktgrupper | ✅ truffet | 🟡 delvis | ❌ mangler |
| A4-03 | bør | Erfaring eller relevant fagbrev knyttet til dekkomlegging | 🟡 delvis | ✅ truffet | ❌ mangler |
| A4-04 | bør | Erfaring fra salg og butikk | ✅ truffet | ✅ truffet | ✅ truffet |
| A4-05 | bør | Behersker norsk skriftlig og muntlig | ✅ truffet | ✅ truffet | 🟡 delvis |
| A4-06 | bør | God forståelse for IT | ✅ truffet | 🟡 delvis | ✅ truffet |
| A4-07 | **må** | Over 18 år | ✅ truffet | ✅ truffet | ✅ truffet |

Ikke regnet som krav: Drømmer du om en hektisk og interessant arbeidshverdag (beskriver jobben); Legg ved søknad + CV i PDF- eller Word-format (søknadsrutine)

Begrunnelser:

- **A4-01 / C1:** Kundeservice-erfaring, men egenskapen er ikke sagt.
- **A4-02 / C1:** Terrengsykling og sykkelbutikk; sykler er en av thansens produktgrupper.
- **A4-03 / C1:** Montering av sykkelstativ og takbokser, ikke dekk.
- **A4-06 / C1:** Python, MATLAB og CAD-verktøy.
- **A4-07 / C1:** Fødselsdato 3. mars 2001.
- **A4-01 / C2:** Kundeservice-erfaring, men egenskapen er ikke sagt.
- **A4-02 / C2:** Jobbet i bilbutikk, men interesse er ikke sagt.
- **A4-06 / C2:** Bare elektronisk pasientjournal.
- **A4-07 / C2:** Fødselsdato 21. august 2003.
- **A4-01 / C3:** Kundebetjening i butikk, men egenskapen er ikke sagt.
- **A4-04 / C3:** Sales assistant i butikk.
- **A4-05 / C3:** Norsk bare B1.
- **A4-06 / C3:** Excel med VBA, SAP og Power BI.
- **A4-07 / C3:** Fødselsdato 9. november 2000.

## A5 St. Olavs hospital (Bemanningssenteret) – Sykepleier (traineesykepleier) (no)

Kilde: https://7483.webcruiter.no/Main2/Recruit/Public/5211777044?language=nb&link_source_id=0  
Merknad: A5-02 er must fordi linjen «Beherske norsk skriftlig og muntlig» står i infinitiv og fortsetter «For å søke traineestilling, må du …».

| ID | Type | Krav | C1 | C2 | C3 |
|---|---|---|---|---|---|
| A5-01 | **må** | I avsluttende fase av sykepleierutdanningen, eller inntil 1 års erfaring som sykepleier | ❌ mangler | ✅ truffet | ❌ mangler |
| A5-02 | **må** | Behersker norsk skriftlig og muntlig | ✅ truffet | ✅ truffet | 🟡 delvis |
| A5-03 | bør | Åpen for rotering ved alle inkluderte avdelinger | ❌ mangler | ✅ truffet | ❌ mangler |
| A5-04 | bør | Ønsker faglige utfordringer og variasjon i arbeidet | ❌ mangler | ✅ truffet | ❌ mangler |
| A5-05 | bør | Tilpasningsdyktig og liker å jobbe ved flere avdelinger | ❌ mangler | ✅ truffet | ❌ mangler |
| A5-06 | bør | Evne til å arbeide selvstendig, systematisk og løsningsorientert | 🟡 delvis | 🟡 delvis | ✅ truffet |
| A5-07 | bør | God teamarbeider med gode kommunikasjons- og samarbeidsevner | ✅ truffet | ✅ truffet | 🟡 delvis |
| A5-08 | bør | Engasjert i sykepleiefaget og lærevillig | ❌ mangler | ✅ truffet | 🟡 delvis |
| A5-09 | bør | Personlig egnethet | 🟡 delvis | 🟡 delvis | 🟡 delvis |

Ikke regnet som krav: Vi ønsker at alle søkere legger ved karakterutskrift i søknaden (søknadsrutine); Hovedsakelig tredelt turnus med arbeid hver 3.helg (arbeidsvilkår); Oppstart er i juni 2027

Begrunnelser:

- **A5-06 / C1:** Detaljfokus peker mot systematisk.
- **A5-07 / C1:** «Trives i team» og forklarer tekniske løsninger.
- **A5-03 / C2:** Ønsker å prøve flere fagområder før spesialisering.
- **A5-06 / C2:** Bare «systematisk».
- **A5-02 / C3:** Norsk bare B1.
- **A5-06 / C3:** Structured og works on own (to av tre deler, prinsipp om sammensatte krav).
- **A5-07 / C3:** Samarbeid på tvers av fag.
- **A5-08 / C3:** «eager to learn», men ikke engasjert i sykepleiefaget.
