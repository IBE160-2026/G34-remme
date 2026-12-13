# Refleksjonsrapport - Programmering med KI

## 1. Gruppeinformasjon

**Gruppenavn:** G34-remme - Lone Ranger

**Gruppemedlemmer:**
- Yvonne Engeset Remme - yvrem6209@himolde.no

**Dato:** 13-12-2026

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet
Det er utviklet en nettapplikasjon, CV & Jobb applikasjonsassistent, med formål om å hjelpe brukeren med å tilpasse en eksisterende CV til ulike stillingsannonser, uten å måtte skrive en helt ny CV for hver søknad. Brukeren limer inn sin egen CV og teksten fra en stillingsannonse. Applikasjonen analyserer deretter sammenhengen mellom CV og stillingsannonsen, for å hjelpe brukeren med å tydeligere hva som kan forbedres i CV-en for å treffe kravene til stillingen. Applikasjonen beregner en match-score som gir en pekepinn på hvor god den nåværende CV-en er i forhold til stillingsannonsens krav. Et mål med applikasjonen er at den ikke skal generere kompetanse eller erfaring som brukeren ikke har, men heller hjelpe brukeren med å fremheve allerede eksisterende kompetanse.

### 2.2 Arbeidsmetodikk
Utviklingen av nettapplikasjonen ble gjennomført individuelt ved hjelp av Claude som utviklingsassistent. Ettersom oppgaven ble gjennmoført ved siden av en fulltidsjobb, var effektivitet og tidbegrensninger en årsak til hvorfor organiseringen av arbeidet førte til at Claude fikk en større rolle i utviklingsprosessen enn det som opprennelig var planlagt. Arbeidet ble strukturert ved hjelp av BMAD-metoden som jeg fulgte steg for steg gjennom plaleggingsprosessen og frem mot implementeringen av applikasjonen.

Git ble benyttet som et verktøy for versjonskontroll. Ettersom oppgaven ble gjennomført individuelt, var det kun jeg som benyttet kommandoene git pull og git push manuelt. Jeg benyttet git commit for å registrere endringene som ble gjort lokalt på datamaskinen, og ved hjelp av git push ble endringene overført til GitHub. Selv om oppgaven ble gjennomført individuelt, var versjonskontroll nyttig for å dokumentere utviklingsprosessen, opprettholde en historikk over endringene som ble gjort, og gav mulighet til å gå tilbake til tidligere versjoner underveis.

Claude Code ble brukt som en aktiv sparringspartner og utvikler gjennom oppgaven. Claude foreslo løsninger, skrev kode, forklarte feil og hjalp meg med å strukturere prosjektet. Det ble også benyttet i forbindelse med planlegging, dokumentasjon, testing og kvalitetssikring. Jeg måtte likevel vurdere forslagene, teste funksjonaliteten og ta de endelige avgjørelsene selv.

### 2.3 Teknologi og verktøy
Nedenfor vises en liste over de viktigste teknologiene og verktøyene som ble benyttet:
- Frontend: Next.js og TypeScript.
- Backend: Python og FastAPI.
- Databse: Ingen database benyttes. Midlertidig lagring av CV og stillingsannonse sjer i nettleseren ved hjelp av sessionStorage.
- KI-integrasjon: Anthropic API.
- KI-verktøy: Claude Code.
- Utviklingsmetodikk: BMAD.
- Utviklingsmiljø: VScode (Visual Studio Code).
- Versjonskontroll: Git og GitHub.
- Containerteknologi: Docker.
- Testverktøy: Pytest, Vitest og Playwright.
- Kodekvalitet: Ruff, ESLint og Prettier.

### 2.4 Utviklingsfaser

**Fase 1: Planlegging**
Foreleser presenterte flere forslag til applikasjoner med ulike vanskelighetsgrader. Jeg valge å utvikle en CV- og jobbapplikasjonsassistent, som var kategorisert med middels vanskelighetsgrad. Bakgrunnen for valget var at applikasjonen er relevant for studenter som skal ut i arbeidsmarkedet etter endt utdanning, og selv om eg selv allerede er i arbeid følte jeg denne traff meg best da de ikke er lenge siden dette selv gjaldt meg.

I planleggingsfasen benyttet jeg meg av tankekartmetoden for å generere ulike ideer og kartlegge mulige funksjoner jeg ønsket å ha med i applikajsonen. Deretter vurderte jeg hvilke ideer som var relevant, og hvilke jeg ønsket å gå videre med.

Jeg fulgte BMAD-metoden steg for steg, hvor Claude bidro til å utarbeide product brief, product requirements document (PRD), design, arkitektur og epics and stories. Dette dannet da grunnlaget for videre utvikling av applikasjonen.

I forbindelse med utformingen av brukergrensesnittet fikk jeg Claude til å generere ti ulike designkonsepter som svg filer. Jeg vurderte disse ut fra ønsket funksjonalitet og utseende, og valgte å kombinere utseende fra konspet 01 med funksjonaliteten fra konsept 09. Gjennom flere iterasjoner ble konsept 14 valgt som det endelige konseptet.

Claude fikk relativ stor frihet til å foreslå og ta tekniske avgjørelser, mens jeg i større grad fokuserte på ønsket funksjonalitet og utseende. Dette var tidsbesparende, men medførte også at jeg ikke nødvendigvis hadde like god forståelse av alle de tekniske valgene som ble tatt.

**Fase 2: Utvikling**
Utviklingsfasen startet med implementering av en story, etterfulgt av gjennomgang og testing. Denne delen av utviklingen ble markert med en tag i GitHub. Denne tag en klarte jeg å slette da jeg valgte å endre arbeidsmetodikk ved å benytte kommandoen /goal i Claude Code. Formålet var å effektivisere utviklingsprosessen ved å la Claude gjennomføre flere stories uten at jeg måtte initiere hver enkelte story manuelt.

For å opprettholde kontroll over utviklingsprosessen ble det utarbeidet en GOAL.md-fil med rammer for det autonome arbeidet. Det ble blant annet satt følgende krav:
-Implementering av epic 1 og 2, med stopp før epic 3.
-Gjennomføring av en story om gangen ved hjelp av egne KI-agenter
-Oppretelse av separate Git-grener og pull requests for hver epic
-Automatisk overføring av endringer til GitHub, men uten atomatisk sammenslåing av utviklingsgrenene.
-Kostnadstak på 1,20 USD for faktiske kall til Claud API
-Dokumentasjon av arbeidsøkter og gjennomført arbeid
-Automatisert testing av brukergrensesnittet

Min rolle i denne fasen var hovedsakelig å vurdere funksjonaliteten og utformingen av applikasjonen, mens Claude stod for store deler av den tekniske implementeringen. Denne arbeidsmetodikken bidro til å effektivisere utviklingsprosessen, men reduserte samtidig min direkte involvering i enkelte av de tekniske detaljene. Dette er noe jeg i ettertid ser både fordeler og ulemper ved, særlig med tanke på balansen mellom effektivitet og læringsutbytte.

**Fase 3: Testing og kvalitetssikring**
Testing og kvalitetssikring ble gjennomført våde av meg og ved hjelp av Claude. Jeg vil anslål at arbeidsfordelingen knuttet til testing var omtrent 50/50. Jeg gjennomførte selv demotesten og den avsluttende testen av applikasjonen, samt at min samboer fikk testet og se hvordan applikasjonen ble oppfattet av noen som ikke var med på å utvikle den.

Ettersom KI både ble benyttet som utviklingsverktøy og inngår som en del av funksjonaliteten i den ferdige applikasjonen, var det nødvendig å vurdere både kvaliteten på den genererte koden og påliteligheten til å analysene applikasjonen gjennomfører. Det ble gjennomført automatisete tester av både frontend og backend, samt testing av brukergrensesnittet, tilgjengelihet og applikasjonens analyseresultater. Det ble også gjennomført testing av ulike innsillinger for KI-modellen for å vurdere sammenhengen mellom kvalitet, analysetid og kostnad.

Selv om Claude bidro til testing og kvalitetssikring, var det fortsatt mitt ansvar å vurdere hvorvidt applikasjonen fungerte etter hensikten.

**Fase 4: Ferdigstilling**
I den avsluttende fasen ble applikasjonen testet og dokumentasjonen ferdigstilt. Jeg vurderte selv hvilke begrensninger ved applikasjonen som kunne aksepteres innenfor prosjektets tidsramme.

Det vil alltid være muligheter for videreutvikling og forbedring av en applikasjon. Det var derfor nødvendig å prioritere funkjosnalitet og kvalitet opp mot tilgjengelig tid, fremfor å forsøke å utvikle et produkt uten begrensninger.

Kjente begrensniger, testresultater og informasjon om oppstart og bruk av applikasjonen ble dokumentert i README.md. Prompter, arbeidsøkter, utfordringer og avgjørelser fra de ulike utviklingsfasene er dokumentert i prosjektets GitHub-repository under -logs/yvonne/. Insjuksjonene for den autonomoe utviklingen er dokumentert i GOAL.md. Oppgaven ble avslutningsvis gjort tilgjengelig gjennom GitHub.

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer
[Beskriv 2-3 konkrete tekniske problemer dere møtte]

**Utfordring 1: Brukerbegrensninger og utviklingsmiljø**
- Problem: Under større utviklingsfaser nådde jeg flere ganger brukergrensen i Claude, som førte til avbrudd i utviklingsprosessen. Første gangen dette skjedde, opplevde jeg usikkerhet knyttet til hvor prosjektfilene befant seg, og hvordan jeg skulle finne tilbake til utviklingsmiljøet og starte serveren igjen. Jeg trodde først at deler av arbeidet hadde gått tapt, men prosjektfilene var fortsatt intakte.
- Løsning: Ved å benytte funksjonen "Open Fodler" i VScode kunne jeg åpne riktig arbeidsmappe og søge for at det videre arbeidet ble gjennomført i riktig prosjektmappe.
- KI sin rolle: KI bidro til å forklare hvordan utviklingsmiljøet var organisert. Samtidig syliggjorde utfordringen hvor avhengig jeg hadde blitt av KI, og hvor viktig det er å ha en grunnleggende forståelse av utviklingsmiljøet, filstrukturen og versjonskontroll for å kunne håndtere slike situasjoner selv.

**Utfordring 2: Responsivt design**
- Problem: Under tilgjengelighetsrevisjonen ble det avdekket at brukergrensesnittet ikke tilpasset seg alle skjermstørrekser på en tilfredsstillende måte. Enkelte skjermbredder førte til horisontal rulling, noe som påvirket brukervennligheten.
- Løsning: Layouten ble justert slik at elementene i brukergrensesnittet i større grad tilpasset seg tilgjengelig skjermbredde. Det ble også gjort endringer i sidemargene.
- KI sin rolle: Claude bidro til å identifisere tekniske årsaker til problemet og implementere nødvendige endringer. Utfordringen viste at et design som fungerer godt ved en skjermstørrelse. ikke nødvendigvis fungerer like godt ved andre skjermstørrelser. Det er derfor viktig å teste applikasjonen under ulike bruksforhold.

**Utfordring 3: Froskjeller mellom operativsystemer**
-Problem: Under sluttsjekken av applikasjonen fra en ny klon av prosjektet oppstod det en feil i Prettier-testen. Feilen var knyttet til forskjeller i håndtering av linjeskift i prosjektfilene på Windows.
-Løsning: Konfigurasjonen i Prettier ble endret slik at ulike typer linjeskift kunne håndteres. Det ble senere også lagt til en .editorcofig-fil for å bridra til en mer konsekvent formatering av prosjektfilene.
-KI sin rolle: Claude bidro til å identifisere årsaken til feilen og foreslå en løsning. Dette illustrerer hvordan KI kan være nyttig ved feilsøking av tekniske problemer som ikke nødvendigvis er direkte knyttet til applikasjonens funksjonalitet.

### 3.2 Samarbeidsutfordringer
Ettersom oppgaven ble gjennomført individuelt, oppstod det ingen samarbeidutfordinger mellom gruppemedlemmer. Det var likevel enkelte utfordinger knyttet til kommunikasjonen mellom meg og KI. Jeg hadde relativt klare visjoner for applikasjonens funksjonalitet og utseende, men det kunne være utfordrende å formidle disse på en måte som gjorde at Claude forstod hva jeg ønsket. Det ble derfor viktig å gi tydelige instrukser og rammer forarbeidet.

En fordel ved å benytte KI som sparringspartner når mad gjør oppgaven individuelt var at jeg kunne få alternative forslag og innspill til egne ideer, selv om oppgaven ble gjennomført individuelt. Dette ga meg muligheten til å vurdere ulike løsninger fremfor å kun basere utviklingen på egne tanker og ideer. samtidg er det en forskjell mellom å samarbeide med andre mennesker og å benytte KI som sparringspartner. KI kan komme med forslag og argumenter, men det er fortsatt mitt ansvar å vurdere hvorvidt dissse var relevante og hensiktsmessige for oppgaven.

### 3.3 KI-spesifikke utfordringer
En KI-spesifikk utfordring i oppgaven var at KI ikke bare ble benyttet til utvikling av applikasjonen, men også inngår som en sentral el av applikasjonens funksjonalitet.

Et viktig krav var at applikasjonen ikke skulle dikte opp kompetanse eller erfaring som brukeren ikke har. For å redusere denne risikoen ble det implementert en kontrill av sitatene som benyttes som grunnlag for analysen, faktisk finnes i CV-en. Det ble også gjennomført testing mot et testsett med stillingsannonser og fiktive CV-er med tilhørende fasit.

Til tross for dette ble det under brukertestern identifisert et hint knyttet til erfaring som ikke var dokumentert i CV-en. Dette viser at selv om enkelte deler av KI-genererte resultater kan kontrolleres gjennom programmerte regler, er det vanskeligere å kvalitetssikre alle vurderinger og anbefalinger KI gir.

En annen utfording var å balansere kvaliteten på analysene opp mot kostnad og tidsbruk. Ettersom Claude kunne generere og implementere kode langt raskere enn jeg selv kunne sette meg inn i den, oppstod det en ubalanse mellom utviklingshastigheten og egen teksinsk forståelse. Dette ble særlig relevant etter overgangen til den mer autonome arbeidsmetodikken ved bruk av kommandoen /goal. Disse utfordringene synliggjordre viktigheten av testing, tydelige instukser, avgrensninger og dokumentasjon av kjente begrensninger ved bruk av KI.

---

## 4. Kritisk vurdering av KI sin påvirkning

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**
Ki bidro til å effektivisere utviklingsprosessen betraktelig, da Claude stod for store deler av det tekniske arbeidet, mens jeg i større grad fokuserte på avgjørekser knyttet til funksjonalitet og utseende.

Utformingen av design og arkitektur gikk relativt raskt etter at eg hadde vurdert de ulike forslagene Claude genererte, og bestmt hilken retning jeg ønsket å gå videre med. KI gjorde det mulig å utforsek flerer alternativer på kort tid, uten at jeg selv måtte utarbeide hvert enkelt forslag.

Effektiviteten økte ytterligere etter overgangen til bruk av /goal, hvor Calude fikk større selvstendighet i utviklingsprosessn. Dette gjorde det mulig å gjennomføre flere utviklingsoppgaver uten at jeg måtte initeiere hver enkelte story manuelt.

Ettersom oppgavn ble gjennomført individuelt ved siden av en fulltidsjobb, var denne effektiviseringen av stor betydning for gjennomføringen av oppgaven.

**Læring og forståelse:**
Gjennom oppgaven har jeg fått en bedre forstålese av hvordan en utviklingsprosess er strukturert, fra en innledende ide til en fungerende applikasjon. Jeg har blant annet lært forskjellen mellom Git og GitHub, hvordan versjonskontroll fungerer, hvordan BMAD-metoden kan benyttes til å strukturere en utviklingsprosess, og hvordan frontend og backend kommuniserer med hverandre.

Sel om jeg ikke nødvendigvis forstår alle detaljene i kildekoden, har jeg fått en overordnet forståelse av hvordan applikasjonen er bygget opp og hvordan de ulike komponentene fungerer sammen. Jeg opplever derfor at læringsutbyttet i større grad har vært knyttet tl utviklingsprosessen og produktutvikling enn til selve programmeringen. Jeg ville kunne forklart hvordan applikasjonen fungerer, men ville sannsynligvis hatt utfordringer med å gjennomføre endringer eller oppdateringer i kildekoden uten bistand fra KI.

**Kvalitet på koden:**
Claude foreslo flere løsninger og forbedringer som jeg selv, med begrenset programmeringserfaring, sannsynligvis ikke ville ha tenkt på. Eksempler på dette er strukturering av kildekoden, automatiserte tester, håndtering av personopplysninger, kontroll av KI-generererte sitater og kvalitetssikring av brukergrensesnitt.

KI bidro dermed til at flere aspekter ved programvareutviklingen ble ivaretatt enn det jeg selv ville hatt kompetanse til å gjennomføre. Samtidig er det vanskelig for meg å gjøre en selvstendig vurdering av den tekniske kvaliteten på all koden, nettopp fordi min egen programmeringskompetanse er begrenset. Selv om applikasjonen fungerer etter hensikten, betyr ikke dette nødvendigvis at alle teniske løsninger er optimale.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**
En utfordring ved bruk av KI var at jeg i stor grad stolte på Claude sine vurderinger av kvaliteten på arbeidet som ble gjennomført. Når Claude rapporterte at tester var gjennomført og at funkjsonaliteten fungerte, hadde jeg en tendens til å akseptere dette uten å foreta en selvstendig vurdering av alle resultatene.

Selv om jeg gjennomførte egne tester, var det ikke alle deler av kildekoden eller de tekniske løsningene jeg hadde tilstrekkelig kompetanse til å kvalitetssikre selv.

Et konkret eksempel på begrensinger ved KI er resultatene fra brukertesten, hvor applikasjonen genererte et hint knyttet til erfaring som ikke var dokumentert i CV-en. Dette skjedde til tross for at det var implementert kontroller for å redusere risikoen for at KI skulle dikte opp informasjon.

Dette viser at selv om KI kan bidra til både utvikling og kvalitetssikring, er det ikke nødvendigvis tilstrekkelig å benytte KI til å kontrollere sitt eget arbeid. Det er fortsatt behov for menneskelig vurdering av uavhengig testing.

**Avhengighet og forståelse:**
KI fikk en større rolle i utviklingsprosessen enn det som opprinnelig var planlagt. Ettersom KI er god til å gjennomføre oppgaver raskt, er det ved usikkerhet lett å velge den enkleste løsningen og la KI utføre arbeidet, uten nødvendigvis å sette seg tilstrekkelig inn i hvordan oppgaven ble løst.

Dette ble særlig tydelig på dager hvor jeg hadde jobbet lenge med oppgaven. Når oppgavene ble vanskeligere å forstå, eller motivasjonen ble redusert, var det lettere å overlate en større del av arbeidet til KI.

Jeg opplevde at jeg lærte mer av å gjennomføre den første storyen steg for steg, sammenlignet med den mer autonome utviklingen ved bruk av /goal. Samtidig gikk utviklingsprosessen betydelig raskere etter overgangen til denne arbeidsmetodikken.

Ettersom jeg allerede hadde gjennomført en story med tilhørende gjennomgang og testing, er jeg usikker på hvor mye mer læringsutbytte jeg ville hatt av å gjennomføre alle de resterende storyene på samme måte. Gjentakelse av arbeidsprosessen kunne gitt bedre forsåtelse og erfaring, men ville også vært mer tidkrevende,

Den første gjennomføringen ble markert med en tag på GitHub. Denne ble dessverre senere slettet av meg, da jeg på det tidspunktet ikke hadde tilstrekkelig forståelse av hensikten med å beholde taggen som dokumentajson av en milepæl i utviklingsprosessen. Detter er også et eksempel på at det er viktig å forstå verktøyene man benytter, selv im KI kan bistå med bruken av dem.

**Kreativitet og problemløsning:**
Jeg opplevde ikke at KI hadde en negativ påvirkning på min egen kreativitet. Jeg hadde relativt klare visjoner fr applikasjonen da jeg startet oppgaven. Utfordringen var i større grad å formidle disse tankene på en måte som gjorde at Claude forstod hva jeg ønsket.

Claude presenterte som regel flere alternative løsinger, samtidig som jeg fikk mulighet til å komme med egne forslag eller be om ytterligere informasjon før en avgjørelse ble tatt.

Et eksempel på dette var utviklingen av brukergrensesnittet, hvor jeg kombinerte elementer fra ulike designkonsepter for å komme frem til et design som samsvarte med min egen visjon.

Ettersom oppgaven ble gjennomført individuelt, fungerte Claude som en sparringspartner som ga meg mulighet til å vurdere flere alternativer enn jeg nødvendigvis ville ha kommet frem til på egenhånd.

Den største begrensningen for kreativiteten var etter min vurdering tid, fremfor bruken av KI. Det vil alltid være muligheter for å forbedre eller videreutvikle et produkt, men det var nødvendig å prioritere innenfor oppgavens tidsramme.

### 4.3 Sammenligning: Med og uten KI
Uten bruk av KI ville utviklingsprosessen tatt betydelig lengre tid. Siden jeg har begrenset med programmeringserfaring, ville jeg sannsynligvis støtt på flere tekniske utfordringer som jeg ikke hadde hatt tilstrekkelig kompetanse til å løse selv. En av fordelene med KI er at det er mulig å utvikle et fungerende produkt med relativt begrensede orkunnskaper. Samtidig innebærer dette ikke nødvendigvis at kompetansen øker i samme takt som produkets tekniske kompleksitet.

Uten KI ville jeg i større grad vært nødt til å tilegne meg kunnskap om blant annet programmeirng, feilsøkig og tekniske løsninger før jeg kunne gått videre i utviklingsprosessen. ette kunne gitt et større læringsutbytte innen programmering, men ville samtidig redusert muligheten for å ferdigstille applikasjonen innenor tidsrammen.

Selve progrsmmeringen ville vært den største utfordringen uten KI. I tillegg ville utarbeidelse av design, arkitektur og epics and stories vært mer tidkrevende, ettersom jeg selv måtte ha satt meg inn i flere detaljer og tatt flere tekniske avgjørelser. KI gjorde det mulig å strukturere omfattende arbeidsoppgaver og dokumentasjon på relativt kort tid.

På den andre siden kunne det vært lettere å opprettholde en fullstendig oversikt over utviklingsprosessen dersom jeg selv hadde gjennomført alle oppgavene. Når KI arbeider raskt og gjennomfører flere oppgaver selvstendig, kan det være utfordrende å hlde tritt med endringene som blir gjort.

Etter min vurdering ville sluttresultatet sannsynligvis vært dårligere uten bruk av KI, både med tanke på funksjonalitet og teknsik kvalitet. Det er også usikkert om jeg ville klart å ferdigstille applikasjonen innenfor tidsrammen uten hjelp av KI. Som et individuelt arbeid ville jeg uten KI ikek hatt en sparringspartner som kunne presentere alternative løsninger eller utfordre mine egne ideer. Dersom jeg hadde hatt mer kapasitet med tanke på tid ville jeg likevel ønsket å involvere mg mer i selve programmeringen og de tekniske avgjørelsene.

Når man gjennomfører en sånn oppgave for første gang, er det vanskelig å estimere hvor lang tid de ulike fasene vil ta. Usikkerheten rundt tidsbruk bidro derfor til at jeg proriterte effektivitet og ferdigstilling fremfor å sette meg enda grundigere inn i alle deler av utviklingsprosessen.

### 4.4 Samlet vurdering
Jeg vurdere KI som en netto positiv faktor i utviklingsprosessen. KI gjorde det mulig å utvikle en applikasjon me en funksjonalitet og teknisk kompleksitet som jeg sannsynligvis ikke ville klart å oppnå på egenhånd innenfor oppgavens tidsramme. Ki bidro også til at jeg kunne utforske flere ideer, får alternative løsningsforslag og komme raskere videre når det oppdtof usikkerhet eller teknisek utfordringer.

Samtidig har bruken av KI gått noe på bekostning av min egen tekniske forståelse. Selv om sluttproduktet fugerer, betyr ikke dette nødvendigvis at jeg selv har tilegnet meg kompetansen som kreves for å utvikle et tilsvarende produkt uten hjelp.

En av de viktigste lærdommene var hvor effektiv en utviklingsprosess kan gjennomføres ved hjelp av KI. KI kan bidra tl å redusee tiden som brukes på usikkerhet, overtenking og vurderinger av ulike alternativer, ved å presentere konkrete foralg som man kan ta stilling til. Samtidig har oppgaven vist hvor lett det er å bli avhengg av KI, særlig når man arbeider innenfor et fagområde hvor man har begrensede forkunnskaper.

Jeg har derfor lært at det er viktig å skille mellom kvaliteten på sluttproduktet og eget læringsutbytte. Et godt sluttprodukt er ikke nødvendigvis en indikasjon på at man selv har opparbeidet seg tilsvarende kompetanse. Ved fremtidige utviklingsprosjekter ville jeg defor forsøkt å finne en bedre balanse mellom effektiv bruk av KI og egen involvering, lsik at KI både fungerer som et utviklingverktøy og et læringsverktøy.

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
Selv om KI har stått for store deler av programmeringen, er det fortsatt jeg som er ansvarlig for koden og sluttproduktet. Bruk av KI fritar ikke utvikleren fra ansvaret med å kontrollere at applikasjonen fungerer etter hensikten, og at den ikke medfører unødvendig risiko for brukeren. Dette kan være utfordrende dersom utvikleren ikke har tilstrekkelig kompetanse til å vurdere kvaliteten på koden som genereres. I min oppgave stolte jeg i stor grad på Claude sine vurdernger, noe som synliggjør utfordringen ved å ha ansvar for et produkt man ikke nødvendigvis har full teknisk forståelse for.

Kvaliteten kan sikres gjennom tydelige krav, testing, kritiske spørsmål og gjennomgang av arbeidet etter hver utviklingsfase.

Ved overgangen til autonom utvikling meg /goal ble det satt rammer for hvilke avgjørelser Claude kunne ta selvstendig. Claude fikk blant annet tillatelse til å opprette pull requests, men ikke til å slå sammen utviklingsgrenene automatisk. På denne måten beholdt jeg beslutningsmyndigheten, selv om store deler av arbeidet ble gjennomført av KI.

Det er likevel viktig å skille mellom å godkjenne en endring og å ha tilstrekkelig kompetanse til å vurdere kvaliteten på endringen. En manuell godkjenning er ikke nødvendigvis en garanti for at koden er tilfredsstillende.

Opphavsrett og intellektuell eiendom var ikken oe jeg i særlig stor grad reflekterte over under utviklingen av applikasjonen, men noe jeg har reflektert over i etterkant. KI-modeller er trent på store mengdrr data, og det kan være vanskelig å vite om generert kode har likhetstrekk med eksisterende kode som er underlagt opphavsrett eller lisensbetingelser.

Det er derfor viktig at utvikleren ikke automatisk antar at all KI-generert kode kan benyttes fritt. Dette gjelder også eksterne biblioteker og andre avhengigheter som KI foreslår å inkludere i prosjektet. Ved eventuell kommersiell bruk av applikasjonen ville det vært hensiktsmessig å undersøke hvilke lisensbetingelser som gjelder, og hvilke rettigheter man har til å benytte og videreutvikle produktet.

### 5.2 Transparens
Jeg mener det bør være åpenhet rundt bruk av KI, både i utdanningssammenheng og i arbeidslivet. Ved å ikke være transparent om omfanget av KI-bruken kan man gi et inntrykk av å ha større kompetanse enn det man faktisk har. Dette kan få konsekvenser dersom man senere forventes å gejnnomføre tilsvarende oppgaver uten hjelp fra KI. I bransjer hvor feil kan få alvorlige konsekvenser, eksemplevis innen helse, legemiddelproduksjon eller kritisk infrastruktur, kan manglende kompetanse og kvalitetssikring i værste fall medføre far for liv og helse. Det er derfor viktig å skille mellom hva en person kan oppnå ved hjelp av KI, og hvilken kompetanse personen selv sitter med.

KI bruk kan dokumenteres ved å beskrive hvordan verktøyet er benyttet, hvilke oppgaver det har bidratt til, og i hvilken grad arbeidet er gjennomført selvstendig. I denne oppgaven er pompter, arbiedsøkter, ufordringer og avgjørelser dokumentert gjennom sejsonslogger i GitHub. I tillegg er rammene for den autonome utviklingen dokumentert i GOAL.md. Dene dokumentasjonen bidrar til sporbarhet og gjør det mulig for andre å få innsikt i hvordan applikasjonen ble utviklet, og hvilken rolle KI hadde i utviklingsprosessen.

Manglende åpenhet kan føre til at andre overvurderer kompetansen til personen som har gjennomført arbeidet. Dette kan skape forventinger som vedkommende ikke har forutsetninger til å innfri, og manglede kompetanse vil sannsynligvis komme til syne på et senere tidspunkt.

I utdanningssammenheng kan det også være vanskelig å vurdere studentens faktiske læringsutbytte dersom det ikke fremkommer hvilke deler av arbeidet studenten har gjennomført selv. Jeg mener derfor at åpenhet rundt KI bruk er viktig for å oppretthlde tillit og gi et realistisk bilde av egen kompetanse.

### 5.3 Påvirkning på læring og kompetanse
Ki kan bidra til raskere tilegnelse av kunnskap ved å forklare konsepter, presentere alternative løsninger og bistå med problemløsning. Samtidig kan omfattende bruk av KI føre til at man ikke utvikler tilstrekkelig selvstendig kompetanse.

Jeg bruker mye KI både privat og i jobbsammenheng og en ting jeg har lagt merke til som har for meg personlig hatt negativ effekt er at når jeg skal starte på noe nytt så sliter jeg med å tenke ut hvor eller hvordan jeg skal begynne, da det er så mye raskere og lettvindt å spørre KI om hva den ville gjort.

I løpet av denne oppgaven har jeg erfart at det er mulig å utvikle en relativt kompleks appliksjon uten å ha mye forkunnskaper. Detter er en fordel med tanke på tilgjengelighet og effektivitet, men kan også være en utfordring dersom man senere skal vedlikeholde eller videreutvikle applikasjonen. Ved å bli for avhengig av KI kan det bli vanskelig å håndtere situasjoner hvor KI ikke er tilgjengelig, eller hvor verktøyet ikke klarer å løse problemet.

Dersom KI kontinuerlig benyttes til å løse utfordringer man møter, kan man gå glipp av læringsutbyttet som ligger i å forsøke å løse problemene selv. På lengre sikt kan dette også påvirke evnen til å identifisere feil i arbeidet som KI utfører.

Jeg mener det er viktig å tilpasse bruken av KI etter formålet med oppgaven. Dersom hovedmålet er å utvikle et produkt innenfor en begrenset tidsramme, kan omfattende bruk av KI være hensiktmessig. Men, dersom hovedmålet er å utvikle egen kompetanse, bør man i større grad vurdere å involvere seg i arbeidet og forstå hvordan oppgavene løses.

Det betyr ikke nødvendigvis at alle arbeidsoppgaver må gjennomføres manuelt. Etter å ha gjennomført en arbeidsprosess selv og opparbeidet seg en forståelse av hvordan den fungerer, kan det være hesiktsmessig å automatisere enkelte gjentakende oppgaver. Utfordringen ligger i å vurdere når man har opparbeidet seg tilstrekkelig forsåtelse til å kunne overlate oppgaven til KI.

### 5.4 Arbeidsmarkedet
Økt bruk av KI kan føre til endringer i hvilke arbeidsoppgaver som utføres av mennesker, og hvilke som automatiseres. ppgaver knyttet til rutinemessig programmering, dokumentasjon og testing kan i større grad gjennomføres ved hjelp av KI. Dette betyr ikke nødvedigvis at behovet for utviklere forsvinner, men at arbiedsoppgavene og kompetansekravene kan endre seg.

Min egen oppgave illustrerer hvordan personer med begrenset programmeringserfaring kan utvikle appliksjoner som tidligere ville krevd betydelig mer teknisk kompetanse eller hjelp fra andre. Dette kan gjøre programvareutvikling mer tilgejngelig for personer med kompetanse innen andre fagområder, samtidig som det stiller større krav til kvalitetssikring og ansvarlig bruk av teknologien.

Jeg tror kompetanse innen systemforståelse, kvalitetssikring, datasikkerhet, arkitektur og kritisk vurdering av KI-genererte løsinger vi lbli stadig viktigere. Det kan bli mindre behov for å gjennomføre enkelte rutinemessige programmeringsopgaver manuelt. Samtidig vil det fortsatt være behov for personer som forstår hvordan koden fungerer, og som kan identifisere feil eller svakheter som KI ikke nødvendigvis oppdager. Evnen tl å formulere tydelige krav, forstå brukerbehov og vurdere ulike løsningsforslag kan også få større betydning.

Jeg mener KI ha kommet for å bli, og ser allerede at mulighetene knyttet til bruka av KI diskuteres på min egen arbeidsplass. Selv om jeg ikke nødvendigvis skal arbeide som programmerer, ser jeg verdien av å ha en grunnleggende forståelse av programvareutvikling og hvordan KI kan benyttes til å løse praktiske problemer.

Innenfor fagområder som logistikk og produkjson kan KI gjøre det lettere å utvikle digitale verktøy som er tilpasset konkrete behov i virksomheten, eksempelvis innen produksjonsplaneggeing og effektivisering av asrbiedsprosesser. Personer med fagkompetanse og forsåtelse av virksomhetens arbiedsprosesser kan dermed få større muligheter til å bidra ril utvikling av digitale løsninger, uten nødvendigvis å ha omfattende programmeringskompetanse.

Jeg tror derfor det vil være viktig å tilegne seg kompetanse inne bruk av KI, uavhengig av hvilket fagområde man arbeider innefor. Samtidig vil det være viktig å forstå begrensningene ved egen kompetanse og vite når det er nødvendig å involvere personer med mer spesialisert teknsik kunnskap.

### 5.5 Datasikkerhet og personvern
I utviklingsprosessen fikk Claude tilgang til prosjektets kildekode, dokumentasjon, kravspesifikajsoner og testmateriale. Under testing av applikasjonen ble det benyttet fiktive CV-er, slik at reelle personopplysninger fra CV-er ikke ble delt med KI-modellen. Det er viktig å skille mellom informasjon som ble delt med KI under utviklingen, og informasjon som deles med KI ved bruk av den ferdige applikasjonen. Applikasjonen har to ulike moduser. I demomodus benyttes et forhåndsdefinert eksempel uten at informasjon sendes til en ekstern KI-tjeneste. Ved bruk av applikasjonen med en gyldig API-nøkkel sendes derimot hele CV-en og stillingsannonsen til Anthropic SPI for analyse. En CV kan innhelode personopplysninger som navn, kontaktinformasjon, utdanning og arbeidshistorikk. Dette innebærer at bruk av applikasjonen med reelle CV-er kan medføre en personvernrisiko.

En konkret sikkerhetsutfordring i utviklingsprosessen var at API-nøkkelen ikke ble håndtert korrekt. Ved innlegging av nøkkelen i en tekstfil gjelte jeg et = tegn som skulle bidra til å hindre at Claude eksponerte nøkkelen. Claude oppdaget dette og anbefalte meg å tilbakekalle den eksisterende nøkkelen og opprette en ny. En eksponert API-nøkkel kan gi uvedkommende mulighet til å benytte en tjeneste på vegne av eieren av nøkkelen, noe som blant annet kan medføre økonomiske konsekvenser.

Hendelsen synliggjorde hvor små feil som potensielt kan få store sikkerhetsmessige konsekvenser. I dette tilfellet var det KI som ientifiserte problemet og foreslo korrigerende tiltak, fremfor at jeg selv oppdaget det. I den ferdige applikasjonen benyttes en .env-fil til oppbevaring av SPI-nøkkelen, Denne filen er ekskludert fra Git gjennom .gitignore, slik at den ikke skal overføres til GitHub ved ordinær bruk av versjonskontroll.

En annen risiko er at personopplysninger sendes til en ekstern tjenesteleverandør. Selv om aplikasjonen ikke lagrer CV-er permanent, innebærer ikke dette at informasjonen ikke kan lagres eller behandles av den eksterne tjenesteleverandøren. Hvordan Anthropic behandler og eventuelt oppbevarer informasjonen, må vurderes ut fra gjeldende avtaler og vilkår for tjenesten.

For sikkerhet ved bruk av KI burde det vurderes hvilken informasjon KI faktisk trenger tilgang til for å gjennomføre en oppgave. Personopplysninger, konfidensiell informasjon, API-nøkler og annen sensitiv informasjon bør ikke deles dersom dette ikke er nødvendig.

Sikkerhets- og personvernstiltakene i oppgaven ble i hovedsak foreslått av Claude. Det er blant annt implementert følgende tiltak og løsninger:
-Applikasjonen benytter ingen databse.
-CV og stillingsannonse lagres ikke permanent på serveren.
-Midlertidig lagring i nettleseren skjer ved hjelp av sessionStorage.
-Analyseresultater lagres ikke permanent.
-Applikasjonens egne logger inneholder metadata som analysetid, modell, tokenforbruk og kostnader, fremfor innholdet i CV-er og stillingsannonser.
-Demomodus kan benyttes uten å sende informasjon til en ekstern KI-tjeneste.
-Det er implementert automatiserte tester for å kontrollere deler av håndteringen av brukerdata.

Disse løsningene bidrar til å redusere risikoen knyttet til lagring og behandling av personopplysinger, men eliminerer den ikke.

En mulig forbedring ved videreutvikling av applikasjonen vil være å undersøke hvordan unødvendig personopplysninger kan fjernes før informasjonen sendes til KI-modellen. Eksempelvis vil navn og kontakinformasjon normalt ikke være nødvendig for å vurdere hvordan en persons kompetanse samsvarer med kravene i en stillingsannonse. Dette vil være i tråd med prinsippet om dataminimering.

Ved eventuell kommersiell bruk av applikasjonen vil det også være nødvendig å gjennomføre en grundigere vurdering av personvern, informasjonssikkerhet og relevante krav i personvernregelverket.

Jeg opplever at KI har bidratt positivt til datasikkerheten i oppgaven ved å foreslå tiltak jeg selv ikke nødvendigvis ville hatt kompetanse til å identifisere. Samtidig er det en utfordring at jeg heller ikke nødvendigvis har tilstrekkelig kompetanse til å vurdere om de foreslåtte tiltakene er tilstrekkelige. Dette understreker at selv om KI kan bidra til å identifisere sikkerhetsrisikoer og implementere tiltak, ligger ansvaret for sikkerheten fortsatt hos utvikleren.

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
Om KI-generert kode er lettere eller vanskeligere å vedlikeholde, avhenger blant annet av hvordan koden er strukturert, dokumentert og kvalitetssikret under utviklingen.

Gjennom bruk av BMAD-metoden ble det itarbeidet dokumentasjon knyttet til blant annet kravspesifikasjoner, arkitektur og epics and stories. Dette gir et grunnlag for å forstå hvilke tekniske avgjørelser som er tatt, og hvilke krav applikasjonen skal oppfylle. Applikasjonen har et tydelig skille mellom frontend og backend, hvor de ulike komponentene har forskjellige ansvarsområder. En lsik struktur kan gjøre det lettere å identifisere hvilke deler av applikasjonen som må endres ved videreutvikling.

Jeg vurderer dokumentasjonen som tilstrekkelig til at jeg kunne tatt opp igjen prosjektet på et senere tidspunkt, med hjelp fra KI, siden arbeidsøktene under utviklingen er dokumentert gjennom sejsonsjlogger. Utfordringen er å vite hvor man skal lete, eller å ha tålmodighet til å gjennomgå dokumentasjonen. Det er likevel viktig å skille mellom hvor vedlikeholdbar koden er rent teknisk, og om personen som har utviklet applikasjonen, har tilstrekkelig kompetanse til å vedlikeholde den. I mitt tilfelle ville jeg sannsynligvis fortsatt vært avhengig av KI ved endringer og videreutvikling.

Jeg har i liten grad forholdt meg direkte til kildekoden under utviklingen, og har hovedsakelig forholdt meg til dokumentajsonen, terminalen og brukergrensesnittet. Jeg har derfor ikke grunnlag for å gjøre en selvstendig vurdering av kildekodens lesbarhet. Claude har bidratt til å strukturere og dokumentere kildekoden, samt utarbeide dokumentasjon av utviklingsprosessen. README.md innheolder informasjon om applikasjonen og hvordan den kan kjøres, mens øvrig prosjektdokumentasjon beskriver blant annet krav, arkitektur og tekniske avgjørelser.

Bruk av Git og GitHub har også bidratt til sporbarhet gjennom utviklingsprosessen, ved at endringer i kildekoden er dokumentert gjennom commits og pull requests. Omfattende dokumentasjon kan gjøre det lettere for andre uviklere eller nye KI-sesjoner å sette seg inn i oppgaven. Samtidig kan mengden dokumentasjon gjøre det tidkrevende å finne frem til relevant informasjon. Det er derfor viktig at dokumentasjonen ikke bare er omfattende, men også strukturert og oppdatert.

Når det oppstod tekniske utfordringer under utviklingen, henvedte jeg meg direkte til Claude fremfor å forsøke å identifisere og løse problemene selv. Dette var en effektiv måte å håndtere utfordringene på, særlig med tanke på min begrensede erfaring. Claude kunne analysere feilmeldinger, identifisere mulige årsaker og foreslå eller implementere løsninger.

Under utviklingen oppstod det blant annet utfordringer knyttet til responsivt design og formatering av kildekoden, hvor Claude bidro til å løse problemene. Applikasjonen er også utviklet med logging av blant annet analysetid, modell, tokenforbruk, kostnader og feiltyper. Dette gir informasjon som kan benyttes ved fremtidig feilsøking og vurdering av applikasjonens ytelse.

Ulempen ved å henvende meg direkte til KI var at jeg i liten grad fikk erfaring med selvstendig feilsøking. Selv om problemene ble løst, opparbeidet jeg med ikke kompetansen som kreves for å løse tilsvarende problemer på egenhånd.

### 6.2 Standarder og beste praksis
I oppgaven ble det benyttet flere verktøy og metoder for å bidra til en konsistent og strukturert kodebase:
-Ruff for kontroll og formatering av Python-kode.
-ESLint for kontroll av frontend-koden.
-Prettier for konsistent kodeformatering.
-Pytest for automatisert testing av backend.
-Vitest for automatisert testing av frontend.
-Playwright for testing av brukergrensesnitt og brukerflyt.
-Git og GitHub for versjonskontroll og sporbarhet.
-Docker for et mer standardisert kjøremiljø.

Det er også implementert tekniske begrensninger for hvilke deler av kildekoden som kan importere Anthropiv-biblioteket. Dette bidrar til å opprettholde skillet mellom ulike ansvarsområder i applikasjonen. Jeg kontrollerte ikke Claude sine tekniske forslag opp mot eksterne kilder eller offisiell dokumentasjon. Jeg stolte i stor grad på at Calude foreslo hensiktsmessige løsinger og fulgte etablerte prinsipper for programvareutvikling. Selv om oppgaven benytter flere verktøy for kodekvalitet og testing, har jeg derfor ikke grunnlag for å konkludere med at alle tekniske løsninger følger beste praksis.

Teknologi utvikler seg kontinuerlig, og informasjonen KI basrere sine forslag på, er ikke nødvendigvis oppdatert. KI kan også foreslå løsninger som fungerer isolert sett, men som ikke er hensiktsmessige i sammneheng med resten av applikasjonen. Siden jeg ikke kontrollerte de tekniske forslagene mot eksterne kilder, kan jeg heller ikke utelukke at enkelte løsninger i applikajsonen er utdaterte eller mindre hensiktsmessige enn tilgjengelige alternativer.

Ved fremtidige utviklingsprosjekter vil det derfor være hensiktsmessig å kontrollere sentrale tekniske avgjørelser opp mot offisiell dokumentasjon, samt undersøke hvorvidt beynttede biblioteker fortsatt vdlikeholdes og har kjente sikkerhetssårbarheter.

I oppgaven ble det blant annet benyttet et testsett med fiktive CV-er og stillingsannonser, hvor resultatene fra applikasjonen kunne sammenlignes med forventede resultater. Dette gjorde det mulig å vurdere kvaliteten på analysene fremfor kun å kontrollere at applikasjonen teknisk sett fungerte.

I tillegg ble det gjennomført tester av blant annet brukergrensesnitt, datalagring og håndtering av analyseresultater. Det er viktig å skille mellom tesitn av selve kildekoden og tesint av resultatene som genereres av KI-modellen. Selv om kildekoden fungerer som forventet, kan KI-modellen fortsatt genererer feilaktige eller misvisende analyser.

En annen utfording er at Claude har bidratt til både utviklingen av applikasjonen og utarbeidelsen av flere av testene. Det er dermed en risiko for at de samme antakelsene som ligger til grunn for implementeringen, også ligger til grunn for testingen. Manuell testing og uavhengig gjennomgang av krav og testresultater er derfor viktige supplementer til KI-genererete tester. Ved å kun basere seg på KI sine egne vurderinger kan det være vanskelig å identifisere svakheter som KI ikke selv har tatt høyde for.

### 6.3 Fremtidig utvikling
Jeg tror KI i økende grad vil bli en integrert del av programvareutvikling, både innen planlegging, programmering, testing, dokumentasjon og vedlikehold. Gjennom denne oppgaven har jeg erfart hvordan KI kan gå fra å fungere som en assistent som besvarer spørsmål og foreslår løsninger, til å gjennomføre større utviklingsoppgaver relativt selvstendig.

Overgangen fra manuell gjennomføring av stories til bruk av /goal illustrerer hvordan utviklerens rolle i større grad kan dreie seg om å definere mål, sette rammer, vurdere resultater og ta avgjørelser, fremfor å skrive hver enkelt del av kildekoden. Jeg tror også at KI vil gjøre det lettere for personer uten omfattende programmeringskompetanse å utvikle egne digitale verktøy. Dette kan bidra til at personer med fagkompetanse innen andre områder i større grad kan delta direkte i utviklingen av løsniger på egne problemstillinger. Samtidig vil det fortsatt være behov for teknisk kompetanse for å sikre at løsningene er pålitelige, sikre og vedlikeholdbare over tid.

I tillegg tror jeg føkgende ferdigheter vil bli stadig viktigere:
-Evnen til å formulere tydelige krav og mål.
-Forståese av systemarkitektur og sammenhengen mellom ulike komponenter.
-Kritisk vurdering av KI-genererte løsninger.
-TEsing, kvalitetssikring og feilsøking.
-Forståelse av datasikkerhet og personvern.
-Evnen til å kommunisere effektivt med KI-verktøy.
-Forståelse av når KI kan arbeide selvstendig, og når det er behov for menneskelig kontroll.

Gjennom oppgaven har jeg erfart at det ikke nødvendigvis er tilstrekkelig å kunne formulere gode prompter. Man må også kunne vurdere om resultatet faktisk samsvarer med behovet og kravene som er definert.

Basert på erfaringene fra oppgaven ville jeg benyttet både BMAD-metoden og /goal igjen i fremtidige utviklingsprosjekter. BMAD bidro til å strukturere utviklingsprosessen og sikre at flere aspekter ved programvarutvikling ble ivaretatt. Bruken av /goal bidro til å effektivisere gjennomføringen av utviklingsoppgavene.

Jeg ville anbefalt å gjennomføre enkelte utviklingsoppgaver steg for steg før man eventuelt går over til mer autonom bruk av KI. Dette kan bidra til en bedre forståelse av arbeidsprosessen og gjøre det lettere å vurdere hvilke oppgaver som kan automatiseres. Ved bruk av autonom KI bør det etableres tydelige rammer og kontrollpunkter, hvor utvikleren vurderer resultatetne før arbeidet fortsetter. Dokumentasjon, versjonskontroll og testing bør være en integrert del av utviklingsprosessen.

Ved eventuell videreutvikling av min egen applikasjon ville jeg prioritert følgende:
-Utvide muligheter for innlegging av informsjon ved mulighet for å lime inn bilder, lenker eller laste opp pdf-fil av CV-er og stillingsanonser.
-Undersøke hvordan personopplysninger kan beskyttes bedre, blant annet ved å begrense hvilke opplysninger som sendes til den eksterne KI-tjenesten.
-Viderutvikle brukergrensesnittet og brukerflyten, blant annet basett på tilbakemeldinger fra flere brukertester.

Utvidelse av funksjonaliteten til å omfatte bilder, lenker og pdf-filer vil også medføre nye tekniske utfordringer knyttet til uthenting av tekst, filhåndtering, datasikkerhet og kvalitetssikring av informasjonen som analyseres. Ved videreutvikling vil det derfor være viktig å vurdere hvordan ny funksjonalitet påvirker både eksisterende løsninger og sikkerheten i applikasjonen. KI bør etter min vurdering benyttes som et verktøy for å effektifisere og forbedre utviklingsprosessen, men ikke som en erstaning for menneskelig vurdering og ansvar.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
[Liste de 3-5 viktigste tingene dere lærte gjennom prosjektet]
1. [Lærdom 1]
2. [Lærdom 2]
3. [Lærdom 3]

### 7.2 Hva ville dere gjort annerledes?
[Reflekter over hva dere ville endret hvis dere skulle startet på nytt]
- [Tekniske valg]
- [Bruk av KI]
- [Samarbeid og organisering]

### 7.3 Anbefalinger
[Deres anbefalinger til andre studenter som skal bruke KI i utvikling]
- [Råd om effektiv bruk av KI]
- [Fallgruver å unngå]
- [Beste praksis dere oppdaget]

### 7.4 Personlig refleksjon (individuelt)

**[Navn på gruppemedlem 1]:**
[Personlig refleksjon over egen læring og utvikling]

**[Navn på gruppemedlem 2]:**
[Personlig refleksjon over egen læring og utvikling]

**[Navn på gruppemedlem 3]:**
[Personlig refleksjon over egen læring og utvikling]

---

## 8. Vedlegg (valgfritt)

- Skjermbilder av applikasjonen
- Lenke til GitHub repository
- Annen relevant dokumentasjon

---

**Ordantall:** [Ca. antall ord]

**Forventet lengde:** 3000-5000 ord (avhengig av gruppestørrelse og prosjektets kompleksitet)