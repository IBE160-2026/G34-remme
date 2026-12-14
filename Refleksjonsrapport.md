# Refleksjonsrapport - Programmering med KI

## 1. Gruppeinformasjon

**Gruppenavn:** G34-remme - Lone Ranger

**Gruppemedlemmer:**
- Yvonne Engeset Remme - yvrem6209@himolde.no

**Dato:** 14-12-2026

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet
Det er utviklet en nettapplikasjon, CV & Jobb applikasjonsassistent, med formål om å hjelpe brukeren med å tilpasse eksisterende CV til ulike stillingsannonser, uten å måtte skrive en helt ny CV for hver søknad. Brukeren limer inn sin egen CV og teksten fra en stillingsannonse. Applikasjonen analyserer deretter sammenhengen mellom disse og beregner en match-score som skal gi en indikasjon på hvor godt CV-en samsvarer med stillingens krav. Målet med applikasjonen er at den ikke skal generere kompetanse eller erfaring som brukeren ikke har, men heller hjelpe brukeren med å fremheve allerede eksisterende kompetanse.

### 2.2 Arbeidsmetodikk
Utviklingen ble gjennomført individuelt ved hjelp av Claude som utviklingsassistent. Siden oppgaven ble gjennomført ved siden av en fulltidsjobb, førte tidsbegrensningen og behovet for effektivitet til at Claude fikk en større rolle enn opprinnelig planlagt. Arbeidet ble strukturert ved hjelp av BMAD-metoden.
Git og GitHub ble benyttet til versjonskontroll og dokumentasjon av endringer. Jeg benyttet git commit for å registrere endringene som ble gjort lokalt på datamaskinen, og ved hjelp av git push ble endringene overført til GitHub. Siden denne oppgaven ble utført individuelt, var det kun jeg og Claude som benyttet kommandoene. 
Claude Code ble brukt som en aktiv sparringspartner og utvikler gjennom oppgaven. Claude foreslo løsninger, skrev kode, forklarte feil og hjalp meg med å strukturere prosjektet. Det ble også benyttet i forbindelse med planlegging, dokumentasjon, testing og kvalitetssikring. Jeg måtte likevel vurdere forslagene, teste funksjonaliteten og ta de endelige avgjørelsene selv.

### 2.3 Teknologi og verktøy
Teknologiene og verktøyene som ble benyttet:
- Frontend: Next.js og TypeScript.
- Backend: Python og FastAPI.
- Database: Ingen database. Midlertidig lagring av CV og stillingsannonse foregår i nettleseren ved hjelp av sessionStorage.
- KI-integrasjon: Anthropic API.
- KI-verktøy: Claude Code.
- Utviklingsmetodikk: BMAD.
- Utviklingsmiljø: VS Code (Visual Studio Code).
- Versjonskontroll: Git og GitHub.
- Containerteknologi: Docker.
- Testverktøy: Pytest, Vitest og Playwright.
- Kodekvalitet: Ruff, ESLint og Prettier.

### 2.4 Utviklingsfaser

**Fase 1: Planlegging**
Foreleser presenterte flere forslag til applikasjoner med ulike vanskelighetsgrader. Jeg valgte å utvikle en CV- og jobbapplikasjonsassistent, kategorisert med middels vanskelighetsgrad, fordi den er relevant for studenter som skal ut i arbeidsmarkedet. Selv om jeg allerede er i arbeid, er det ikke lenge siden jeg selv var i denne situasjonen, et pluss var at forslaget engasjerte meg mest i forhold til de andre.
I planleggingsfasen benyttet jeg meg av tankekartmetoden for å kartlegge ideer og ønsket funksjonalitet. Deretter fulgte jeg BMAD-metoden steg for steg, hvor Claude bidro til å utarbeide product brief, product requirements document (PRD), design, arkitektur og epics and stories.
Jeg fikk Claude til å generere ti ulike designkonsepter som SVG-filer. Jeg valgte så å kombinere utseendet fra konsept 01 med funksjonaliteten fra konsept 09. Gjennom flere iterasjoner ble konsept 14 valgt som endelig konsept. Claude fikk relativt stor frihet til å ta tekniske avgjørelser, mens jeg hovedsakelig fokuserte på funksjonalitet og utseende.

**Fase 2: Utvikling**
Utviklingsfasen startet med implementering av en story, etterfulgt av gjennomgang og testing. Denne delen av utviklingen ble markert med en tag i GitHub, som jeg senere slettet, da jeg for å effektivisere utviklingsprosessen gikk over til å benytte kommandoen /goal i stedet. Formålet var å effektivisere utviklingsprosessen ved å la Claude gjennomføre flere stories uten at jeg måtte initiere hver enkelte story manuelt.
Det ble utarbeidet en GOAL.md-fil med følgende rammer for det autonome arbeidet:
-Implementering av epic 1 og 2, med stopp før epic 3.
-Gjennomføring av en story om gangen ved hjelp av sub-agenter.
-Separate Git-grener og pull requests for hver epic.
-Automatisk overføring av endringer til GitHub, men uten automatisk sammenslåing av utviklingsgrenene.
-Kostnadstak på 1,20 USD for faktiske kall til Claude API.
-Dokumentasjon av arbeidsøkter og gjennomført arbeid.
-Automatisert testing av brukergrensesnittet.

**Fase 3: Testing og kvalitetssikring**
Jeg vil anslå at arbeidsfordelingen knyttet til testing var omtrent 50/50 mellom meg og Claude. Jeg gjennomførte selv demotesten og den avsluttende testen av applikasjonen, mens min samboer gjennomførte en brukertest for å vurdere hvordan applikasjonen ble oppfattet av noen som ikke hadde deltatt i utviklingen.
Ettersom KI både ble benyttet som utviklingsverktøy og inngår som en del av funksjonaliteten, var det nødvendig å teste både kildekoden og påliteligheten til analyseresultatene. Det ble gjennomført automatiserte tester av både frontend og backend, samt testing av brukergrensesnitt, tilgjengelighet og analyseresultater. Det ble også gjennomført testing av ulike innstillinger for KI-modellen for å vurdere sammenhengen mellom kvalitet, analysetid og kostnad. 

**Fase 4: Ferdigstilling**
I den avsluttende fasen ble applikasjonen testet og dokumentasjonen ferdigstilt. Jeg vurderte selv hvilke begrensninger som kunne aksepteres innenfor oppgavens tidsramme.
Kjente begrensninger, testresultater og informasjon om oppstart og bruk er dokumentert i README.md. Prompter, arbeidsøkter, utfordringer og avgjørelser fra de ulike utviklingsfasene er dokumentert i prosjektets GitHub repository under .logs/yvonne/. Rammene for den autonome utviklingen er dokumentert i GOAL.md. Oppgaven ble avslutningsvis gjort tilgjengelig gjennom GitHub.

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer

**Utfordring 1: Brukerbegrensninger og utviklingsmiljø**
- Problem: Under større utviklingsfaser nådde jeg flere ganger brukergrensen i Claude, noe som førte til avbrudd i utviklingsprosessen. Første gangen opplevde jeg usikkerhet knyttet til hvor prosjektfilene befant seg, og hvordan jeg skulle starte serveren igjen. Jeg trodde først at deler av arbeidet hadde gått tapt, men prosjektfilene var fortsatt intakte.
- Løsning: Ved å benytte funksjonen "Open Folder" i VS Code kunne jeg åpne riktig arbeidsmappe og fortsette utviklingen.
- KI sin rolle: Claude bidro til å forklare hvordan utviklingsmiljøet var organisert. Utfordringen synliggjorde hvor avhengig jeg hadde blitt av KI, og hvor viktig det er å ha en grunnleggende forståelse av utviklingsmiljøet og filstrukturen.

**Utfordring 2: Responsivt design**
- Problem: Under tilgjengelighetsrevisjonen ble det avdekket at enkelte skjermstørrelser førte til horisontal rulling, noe som påvirket brukervennligheten.
- Løsning: Layouten og sidemargene ble justert slik at brukergrensesnittet i større grad tilpasset seg tilgjengelig skjermbredde.
- KI sin rolle: Claude identifiserte tekniske årsaker og implementerte nødvendige endringer. Utfordringen viste betydningen av å teste applikasjonen under ulike bruksforhold.

**Utfordring 3: Froskjeller mellom operativsystemer**
-Problem: Under sluttsjekken fra en ny klon av prosjektet oppstod det en feil i Prettier-testen, knyttet til håndtering av linjeskift på Windows.
-Løsning: Konfigurasjonen i Prettier ble endret, og det ble lagt til en .editorconfig-fil for å sikre mer konsekvent formatering.
-KI sin rolle: Claude identifiserte årsaken og foreslo en løsning på et problem som ikke var direkte knyttet til applikasjonens funksjonalitet.

### 3.2 Samarbeidsutfordringer
Siden oppgaven ble gjennomført individuelt, oppstod det ingen samarbeidsutfordringer mellom gruppemedlemmer. Det var likevel enkelte utfordringer knyttet til kommunikasjonen mellom meg og KI. Jeg hadde relativt klare visjoner for applikasjonens funksjonalitet og utseende, men det kunne være vanskelig å formidle disse på en måte som gjorde at Claude forstod hva jeg ønsket.
En fordel med KI som sparringspartner var at jeg kunne få alternative forslag og innspill til egne ideer, fremfor å kun basere utviklingen på egne vurderinger.

### 3.3 KI-spesifikke utfordringer
En KI-spesifikk utfordring var at KI ikke bare ble benyttet til utvikling av applikasjonen, men også inngår som en sentral del av applikasjonens funksjonalitet.
Et viktig krav var at applikasjonen ikke skulle dikte opp kompetanse eller erfaring. For å redusere denne risikoen ble det implementert en kontroll av sitatene som benyttes som grunnlag for analysen, faktisk finnes i CV-en. Det ble også gjennomført testing med fiktive CV-er mot ekte stillingsannonser med tilhørende fasit.
Til tross for dette ble det under brukertesten identifisert et hint knyttet til erfaring som ikke var dokumentert i CV-en. Dette viser at selv om enkelte deler av KI-genererte resultater kan kontrolleres gjennom programmerte regler, er det vanskeligere å kvalitetssikre alle vurderinger og anbefalinger.
En annen utfordring var å balansere kvaliteten på analyseresultatene opp mot analysetid og kostnad. Utfordringen synliggjorde betydningen av testing og dokumentasjon av kjente begrensninger med KI.

---

## 4. Kritisk vurdering av KI sin påvirkning

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**
KI bidro til å effektivisere utviklingsprosessen betraktelig, da Claude stod for store deler av det tekniske arbeidet, mens jeg i større grad fokuserte på avgjørelser knyttet til funksjonalitet og utseende.
Utformingen av design og arkitektur gikk relativt raskt etter at jeg hadde vurdert forslagene Claude genererte. KI gjorde det mulig å utforske flere alternativer på kort tid.
Effektiviteten økte ytterligere etter overgangen til bruk av /goal, hvor Claude kunne gjennomføre flere utviklingsoppgaver uten at jeg måtte initiere hver enkelt story manuelt.
Gjennom oppgaven har jeg blant annet lært forskjellen mellom Git og GitHub, hvordan versjonskontroll fungerer, hvordan BMAD-metoden kan strukturere en utviklingsprosess, og hvordan frontend og backend kommuniserer med hverandre.

**Læring og forståelse:**
Jeg opplever at læringsutbyttet i større grad har vært knyttet til utviklingsprosessen og produktutviklingen enn til selve programmeringen. Jeg ville kunne forklart hvordan applikasjonen fungerer, men ville hatt utfordringer med å gjennomføre endringer i kildekoden uten hjelp fra KI.

**Kvalitet på koden:**
Claude foreslo flere løsninger og forbedringer som jeg selv, med begrenset programmeringserfaring, sannsynligvis ikke ville tenkt på. Eksempler på dette er strukturering av kildekoden, automatiserte tester, håndtering av personopplysninger og kontroll av KI-genererte sitater.
KI bidro dermed til at flere aspekter ved programvareutviklingen ble ivaretatt. Samtidig har jeg begrensede forutsetninger for å vurdere den tekniske kvaliteten.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**
Jeg stolte i stor grad på Claude sine vurderinger av arbeidet som ble gjennomført. Når Claude rapporterte at tester var gjennomført og at funksjonaliteten fungerte, hadde jeg en tendens til å akseptere dette uten å foreta en selvstendig vurdering av alle resultatene.
Som beskrevet i 3.3 ble det under brukertesten avdekket en svakhet til tross for implementerte kontroller. Dette viser betydningen av menneskelig vurdering og uavhengig testing.

**Avhengighet og forståelse:**
KI fikk en større rolle i utviklingsprosessen enn opprinnelig planlagt. Siden KI er god til å gjennomføre oppgaver raskt, er det ved usikkerhet lett å velge den enkleste løsningen og la KI utføre arbeidet, uten nødvendigvis å sette seg tilstrekkelig inn i hvordan oppgaven ble løst. Dette ble veldig tydelig etter lange arbeidsøkter, når oppgavene ble vanskeligere å forstå eller motivasjonen ble redusert.
Jeg opplevde at jeg lærte mer av å gjennomføre den første storyen steg for steg, sammenlignet med bruk av /goal. Samtidig er jeg usikker på hvor mye større læringsutbytte jeg ville hatt av å gjennomføre alle de resterende storyene på samme måte. Gjentakelse kunne gitt bedre forståelse og erfaring, men ville også vært mer tidkrevende.
Jeg slettet senere taggen som markerte gjennomføringen av den første storyen, fordi jeg på det tidspunktet ikke forstod betydningen av å beholde den som dokumentasjon når jeg byttet metode. Dette illustrerer viktigheten av å forstå verktøyene man benytter, selv om KI kan hjelpe med bruken av dem.

**Kreativitet og problemløsning:**
Jeg opplevde ikke at KI hadde en negativ påvirkning på min egen kreativitet. Jeg hadde relativt klare visjoner for applikasjonen, men det kunne være utfordrende å formidle disse til Claude.
Claude presenterte som regel flere alternative løsninger, samtidig som jeg fikk mulighet til å komme med egne forslag eller be om ytterligere informasjon før en avgjørelse ble tatt. Dette ga meg muligheten til å utforske flere alternativer.
Den største begrensningen for kreativiteten var etter min vurdering tid, fremfor bruken av KI. Det vil alltid være muligheter for å forbedre eller videreutvikle et produkt, men det var nødvendig å prioritere innenfor oppgavens tidsramme.

### 4.3 Sammenligning: Med og uten KI
Uten bruk av KI ville utviklingsprosessen tatt betydelig lengre tid. Siden jeg har begrenset programmeringserfaring, ville jeg sannsynligvis støtt på tekniske utfordringer jeg ikke hadde hatt tilstrekkelig kompetanse til å løse selv. En av fordelene med KI er at det er mulig å utvikle et fungerende produkt med relativt begrensede forkunnskaper. Samtidig innebærer dette ikke nødvendigvis at kompetansen øker i samme takt som produktets tekniske kompleksitet.
Uten KI kunne jeg fått et større læringsutbytte innen programmering og feilsøking. Det kunne også vært lettere å opprettholde oversikten over utviklingsprosessen dersom jeg selv hadde gjennomført alle oppgavene.
Etter min vurdering ville sluttresultatet sannsynligvis vært dårligere uten bruk av KI, både med tanke på funksjonalitet og teknisk kvalitet. Det er også usikkert om jeg ville klart å ferdigstille applikasjonen innenfor tidsrammen.
Når man gjennomfører en sånn oppgave for første gang, er det vanskelig å estimere hvor lang tid de ulike fasene vil ta. Usikkerheten rundt tidsbruk bidro derfor til at jeg prioriterte effektivitet og ferdigstilling, fremfor å sette meg enda grundigere inn i alle deler av utviklingsprosessen.

### 4.4 Samlet vurdering
Jeg vurderer KI som en netto positiv faktor i utviklingsprosessen. KI gjorde det mulig å utvikle en applikasjon med en funksjonalitet og teknisk kompleksitet som jeg sannsynligvis ikke ville klart å oppnå på egenhånd innenfor oppgavens tidsramme.
En av de viktigste lærdommene var hvor effektivt KI kan bidra til å redusere tiden som brukes på usikkerhet og overtenking, ved å presentere konkrete forslag man kan ta stilling til. I tillegg har jeg lært at kvaliteten på sluttproduktet ikke nødvendigvis gjenspeiler eget læringsutbytte. Ved fremtidige utviklingsprosjekter ville jeg derfor forsøkt å finne en bedre balanse mellom effektivitet og egen involvering, slik at KI i større grad fungerer som både utviklingsverktøy og læringsverktøy.

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
Selv om KI har stått for store deler av programmeringen, er det fortsatt jeg som er ansvarlig for koden og sluttproduktet. Dette kan være utfordrende dersom utvikleren ikke har tilstrekkelig kompetanse til å vurdere kvaliteten på koden som genereres.
Kvaliteten kan sikres gjennom tydelige krav, testing, kritiske spørsmål og gjennomgang av arbeidet etter hver utviklingsfase. Ved bruk av /goal beholdt jeg beslutningsmyndigheten ved at Claude kunne opprette pull requests, men ikke slå sammen utviklingsgrenene automatisk. Det er likevel viktig å skille mellom å godkjenne en endring og å ha tilstrekkelig kompetanse til å vurdere kvaliteten på den.
Opphavsrett og intellektuell eiendom var ikke noe jeg i stor grad reflekterte over under utviklingen, men noe jeg har reflektert over i etterkant. Det kan være vanskelig å vite om KI-generert kode har likhetstrekk med eksisterende kode som er underlagt opphavsrett eller lisensbetingelser. Ved eventuell kommersiell bruk ville jeg derfor undersøkt hvilke lisensbetingelser og rettigheter som gjelder for både kildekoden og eksterne biblioteker.

### 5.2 Transparens
Jeg mener det bør være åpenhet rundt bruk av KI, både i utdanningssammenheng og i arbeidslivet. Manglende åpenhet kan gi et inntrykk av at man har større kompetanse enn det man faktisk har, og skape forventninger man ikke har forutsetninger til å innfri. I bransjer som helse og legemiddelproduksjon kan manglende kompetanse og kvalitetssikring i verste fall medføre fare for liv og helse.
KI-bruk bør dokumenteres ved å beskrive hvordan verktøyet er benyttet, hvilke oppgaver det har bidratt til, og i hvilken grad arbeidet er gjennomført selvstendig. I denne oppgaven er dette dokumentert gjennom sesjonslogger i GitHub.
Åpenhet er viktig for å opprettholde tillit og gi et realistisk bilde av egen kompetanse og eget læringsutbytte.

### 5.3 Påvirkning på læring og kompetanse
Jeg bruker mye KI både privat og i jobbsammenheng. En negativ effekt jeg har lagt merke til, er at jeg har fått større utfordringer med å tenke ut hvor eller hvordan jeg skal begynne på nye oppgaver, fordi det er raskere og enklere å spørre KI om hva den ville gjort.
Ved omfattende bruk av KI kan man gå glipp av læringsutbyttet som ligger i å forsøke å løse problemer selv. På lengre sikt kan dette også påvirke evnen til å identifisere feil i arbeidet KI utfører.
Jeg mener derfor at bruken av KI bør tilpasses formålet med oppgaven. Dersom hovedmålet er å utvikle egen kompetanse, bør man involvere seg mer i arbeidet enn dersom hovedmålet er å ferdigstille et produkt innenfor en begrenset tidsramme.

### 5.4 Arbeidsmarkedet
Økt bruk av KI kan føre til at rutinemessige oppgaver innen programmering, dokumentasjon og testing i større grad automatiseres. Dette betyr ikke nødvendigvis at behovet for utviklere forsvinner, men at arbeidsoppgavene og kompetansekravene kan endre seg.
Jeg mener KI har kommet for å bli, og ser allerede at mulighetene knyttet til KI diskuteres på min egen arbeidsplass. Selv om jeg ikke nødvendigvis skal arbeide som programmerer, ser jeg verdien av å ha en grunnleggende forståelse av programvareutvikling.
Innen logistikk og produksjon kan KI gjøre det lettere å utvikle digitale verktøy tilpasset konkrete behov, for eksempel innen produksjonsplanlegging og effektivisering av arbeidsprosesser. Personer med fagkompetanse kan dermed i større grad bidra til utvikling av digitale løsninger. Samtidig er det viktig å forstå begrensningene ved egen kompetanse og vite når det er nødvendig å involvere personer med spesialisert teknisk kunnskap.

### 5.5 Datasikkerhet og personvern
Under utviklingen fikk Claude tilgang til prosjektets kildekode, dokumentasjon og testmateriale. Det ble benyttet fiktive CV-er under testing, slik at reelle personopplysninger fra CV-er ikke ble delt med KI-modellen.
En konkret sikkerhetsutfordring under utviklingen var at API-nøkkelen ikke ble håndtert korrekt. Ved innlegging av nøkkelen i en tekstfil glemte jeg et tegn som skulle bidra til å hindre at Claude eksponerte nøkkelen. Claude oppdaget dette og anbefalte meg å tilbakekalle den eksisterende nøkkelen og opprette en ny. En eksponert API-nøkkel kan gi uvedkommende tilgang til tjenesten på vegne av eieren, noe som blant annet kan medføre økonomiske konsekvenser.
Hendelsen synliggjorde hvordan små feil kan få sikkerhetsmessige konsekvenser. I den ferdige applikasjonen oppbevares API-nøkkelen i en .env-fil som er ekskludert fra Git gjennom .gitignore.
Sikkerhets- og personverntiltakene ble hovedsakelig foreslått av Claude. Følgende løsninger er implementert:
-Applikasjonen benytter ingen database.
-CV og stillingsannonse lagres ikke permanent på serveren.
-Midlertidig lagring i nettleseren skjer ved hjelp av sessionStorage.
-Analyseresultater lagres ikke permanent.
-Applikasjonens egne logger inneholder metadata fremfor innholdet i CV-er og stillingsannonser.
-Demomodus kan benyttes uten ekstern KI-tjeneste.
-Automatiserte tester kontrollerer deler av håndteringen av brukerdata.
Tiltakene reduserer risikoen, men eliminerer den ikke. Selv om applikasjonen ikke lagrer CV-er permanent, kan informasjonen behandles eller oppbevares av den eksterne tjenesteleverandøren. Dette må vurderes ut fra gjeldende avtaler og vilkår.
Jeg opplever at KI har bidratt positivt til datasikkerhet ved å identifisere risikoer og foreslå tiltak jeg selv ikke nødvendigvis ville tenkt på. Utfordringen er at jeg ikke nødvendigvis har tilstrekkelig kompetanse til å vurdere om tiltakene er tilstrekkelige.

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
Om KI-generert kode er lettere eller vanskeligere å vedlikeholde, avhenger blant annet av hvordan koden er strukturert, dokumentert og kvalitetssikret. Applikasjonen har et tydelig skille mellom frontend og backend, noe som kan gjøre det lettere å identifisere hvilke deler som må endres ved videreutvikling.
Jeg vurderer dokumentasjonen som tilstrekkelig til at jeg kunne tatt opp igjen prosjektet på et senere tidspunkt med hjelp fra KI, siden arbeidsøktene er dokumentert gjennom sesjonslogger. Utfordringen er å vite hvor man skal lete, eller å ha tålmodighet til å gjennomgå dokumentasjonen. Det er derfor viktig at dokumentasjonen ikke bare er omfattende, men også strukturert og oppdatert.
Jeg har selv ikke vært inne i kildekoden under utviklingen, men har hovedsakelig forholdt meg til dokumentasjonen, terminalen og brukergrensesnittet. Jeg har derfor ikke grunnlag for å gjøre en selvstendig vurdering av kildekodens lesbarhet eller tekniske vedlikeholdbarhet.
Når det oppstod tekniske utfordringer, henvendte jeg meg direkte til Claude fremfor å forsøke å identifisere og løse problemene selv. Dette var effektivt, men medførte at jeg i liten grad fikk erfaring med selvstendig feilsøking.
Applikasjonens logging av blant annet analysetid, modell, tokenforbruk, kostnader og feiltyper gir et grunnlag for fremtidig feilsøking og vurdering av ytelsen.

### 6.2 Standarder og beste praksis
Som beskrevet i 2.3 ble det benyttet flere verktøy for kodekvalitet, formatering, testing og versjonskontroll. Det er også implementert tekniske begrensninger for hvilke deler av kildekoden som kan importere Anthropic-biblioteket, for å opprettholde skillet mellom ulike ansvarsområder.
Jeg kontrollerte ikke Claude sine tekniske forslag opp mot eksterne kilder eller offisiell dokumentasjon. Selv om det ble benyttet verktøy for kodekvalitet og testing, har jeg derfor ikke grunnlag for å konkludere med at alle løsningene følger beste praksis.
Teknologi utvikler seg kontinuerlig, og KI kan foreslå utdaterte eller mindre hensiktsmessige løsninger. Ved fremtidige utviklingsprosjekter ville jeg derfor kontrollert sentrale tekniske avgjørelser mot offisiell dokumentasjon, samt undersøkt om benyttede biblioteker fortsatt vedlikeholdes og har kjente sikkerhetssårbarheter.
Det er viktig å skille mellom testing av kildekoden og testing av KI-genererte analyser. Selv om kildekoden fungerer som forventet, kan KI-modellen fortsatt generere feilaktige eller misvisende resultater.
Siden Claude har bidratt til både utviklingen og utarbeidelsen av flere av testene, er det en risiko for at de samme antakelsene ligger til grunn for både implementeringen og testingen. Manuell testing og uavhengig gjennomgang av krav og testresultater er derfor viktige supplementer.

### 6.3 Fremtidig utvikling
Jeg tror KI i økende grad vil bli en integrert del av programvareutvikling. Overgangen til autonom utvikling ved bruk av /goal illustrerer hvordan utviklerens rolle i større grad kan dreie seg om å definere mål, sette rammer og vurdere resultater fremfor å skrive hver enkelt del av kildekoden.
Jeg tror følgende ferdigheter vil bli stadig viktigere:
-Evnen til å formulere tydelige krav og mål.
-Forståelse av systemarkitektur.
-Kritisk vurdering av KI-genererte løsninger.
-Testing, kvalitetssikring og feilsøking.
-Forståelse av datasikkerhet og personvern.
-Evnen til å kommunisere effektivt med KI og vurdere behovet for menneskelig kontroll.
Basert på erfaringene fra oppgaven ville jeg benyttet både BMAD-metoden og /goal igjen. Jeg ville anbefalt å gjennomføre enkelte utviklingsoppgaver steg for steg før man eventuelt går over til mer autonom utvikling, samt etablere tydelige rammer og kontrollpunkter.
Ved eventuell videreutvikling av min egen applikasjon ville jeg prioritert følgende:
-Mulighet for å lime inn bilder og lenker eller laste opp PDF-filer av CV-er og stillingsannonser.
-Bedre beskyttelse av personopplysninger
-Forbedre brukergrensesnittet og brukerflyten basert på flere brukertester.
Utvidelse av funksjonalitet vil medføre nye tekniske utfordringer knyttet til uthenting av tekst, filhåndtering og datasikkerhet. Det vil derfor være viktig å vurdere hvordan ny funksjonalitet påvirker eksisterende løsninger og sikkerheten i applikasjonen.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
Gjennom utviklingen av applikasjonen anser jeg følgende som de viktigste lærdommene:
1.  Strukturert utviklingsprosess. BMAD-metoden har gitt meg en forståelse av utviklingsprosessen fra ide til ferdig produkt.
2.  Tilgjengelighet. KI gjør det mulig å utvikle fungerende applikasjoner med begrensede forkunnskaper.
3.  Effektivitet og læring. En effektiv utviklingsprosess er ikke nødvendigvis ensbetydende med et stort læringsutbytte.
4.  Dokumentasjon og versjonskontroll. Fortløpende dokumentasjon av avgjørelser og endringer gir sporbarhet og et grunnlag for videreutvikling.
5.  Ansvar og kritisk vurdering. Det er viktig å være bevisst på begrensningene ved både KI og egen kompetanse.

### 7.2 Hva ville dere gjort annerledes?
Dersom jeg skulle gjennomført oppgaven på nytt, ville jeg fortsatt benyttet BMAD-metoden og /goal, men satt av mer tid til å forstå de tekniske løsningene. Jeg ville satt meg bedre inn i versjonskontroll og utviklingsmiljøet på et tidligere tidspunkt, samt kontrollert sentrale avgjørelser mot offisiell dokumentasjon.
Jeg ville også forsøkt å gjennomføre enkelte mindre endringer og deler av feilsøkingen selv, med KI som veileder fremfor utførende part. Med erfaringen jeg nå har opparbeidet meg, ville jeg hatt et bedre grunnlag for å planlegge tidsbruken og prioritere egen læring underveis.

### 7.3 Anbefalinger
Min anbefaling til studenter som skal gjennomføre en tilsvarende oppgave, er å velge en oppgave de finner interessant og ser nytten av.
Jeg anbefaler å sette seg inn i grunnleggende verktøy og utviklingsmetodikk tidlig, gjennomføre enkelte utviklingsoppgaver steg for steg før man overlater større deler av arbeidet til KI, og dokumentere arbeidet fortløpende.
Det er også viktig å sette seg inn i datasikkerhet og personvern, fremfor å stole blindt på KI. Man bør ikke bli så opptatt av å ferdigstille produktet at man går glipp av muligheten til å utvikle egen kompetanse.

### 7.4 Personlig refleksjon (individuelt)

**Yvonne Engeset Remme:**
Jeg vurderer oppgaven som lærerik og har fått innsikt i et fagområde jeg tidligere hadde begrenset erfaring med. Samtidig har oppgaven gjort meg mer bevisst på hvor lett det er å bli avhengig av KI.
Jeg mener KI har kommet for å bli, og at det derfor er viktig å lære hvordan teknologien kan benyttes på en effektiv, kritisk og ansvarlig måte.
Den viktigste erfaringen jeg tar med meg videre, er ikke nødvendigvis hvordan man utvikler en applikasjon, men hvordan man kan benytte KI til å omsette en ide til et fungerende produkt, samtidig som man er bevisst på eget ansvar og begrensningene ved teknologien.

---

## 8. Vedlegg (valgfritt)

- Lenke til GitHub repository: https://github.com/IBE160-2026/G34-remme/tree/main

---

**Ordantall:** 4035