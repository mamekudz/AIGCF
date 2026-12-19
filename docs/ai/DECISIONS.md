# Entscheidungen

Rekonstruierte Entscheidungen tragen das belegbare Tagesdatum; keine erfundenen Entscheidungszeitpunkte. Quelle für ältere Einträge: Entwickleraufträge dieses Chats, die verlinkten Fachquellen und Git-Stand bis `0c95a48`. Unbekannte Alternativen werden nicht nachträglich als untersucht ausgegeben.

## D01 – Gemeinsamer Kern, Adapter bei den Spielen (16.12.2026, beschlossen/umgesetzt)

Ausgangslage: Oxyd enthält wiederverwendbare Challenge-Funktionen und Spielbesonderheiten. Entscheidung: Funktionen schrittweise nach AIGCF extrahieren, kompatible Schnittstellen und Hostadapter erhalten. Grund: andere Spiele anbinden, ohne bestehende Spiele zu brechen. Alternative vollständige Übernahme der Spielarchitektur verworfen: sie würde unnötige historische Abhängigkeiten verallgemeinern. Konsequenz: unabhängige Adaptertests und Referenzprüfungen; vollständiger Oxyd-Host bleibt außerhalb des Kerns. Siehe [Architektur](ARCHITECTURE.md).

## D02 – Paket statt Unterrepository (16.12.2026, beschlossen/umgesetzt)

Ausgangslage: Unklarheit über Logos und kopierte Dateien in Bolo. Entscheidung: lokale npm-Paketabhängigkeit, reproduzierbare Browserartefakte und portabler Server-Snapshot. Alternativen Submodul und handgepflegte Kopien nicht gewählt: die Paketgrenze passt zur gemeinsam genutzten Laufzeit und vermeidet divergierende Quellen. Folge: lokale Nachbarcheckouts sind Entwicklungskomfort, kein portabler Release. Logos bleiben in AIGCF. [Integrationsvertrag](../../dev/docs/integration.de-DE.src.md).

## D03 – Bolo-Pilot vor allgemeiner Engineplattform (16.12.2026, beschlossen)

Ausgangslage: langfristig Unity, native Systeme und unterschiedliche KI-Laufzeiten gewünscht. Entscheidung: Kern am Bolo-Piloten erproben, Fähigkeiten und Schemas versionieren, Unity zunächst nur als Architekturgegenprobe. Vollständigen Unity-Adapter und übermäßige Vorab-Abstraktion zurückgestellt. Grund: konkrete Integrationsfehler liefern belastbarere Erweiterungspunkte. Folge: bestehende Vertragsgrenzen offen ausweisen.

## D04 – Offline-Lernen mit verifizierten Beispielen (16.12.2026, umgesetzt als Experiment)

Ausgangslage: Regelbot bleibt hängen und verliert Bälle; Entwickler priorisiert lernfähiges Modell. Entscheidung: Nachahmungslernen, Fehlerfenster und isolierte Gegenproben, getrennte Ganzpartie-Splits; CPU-Inferenz. Reines Kopieren des Lehrers erwies sich als unzureichend, Gegenproben verbessern Ziele nur innerhalb ihres Horizonts. WebGL/WebGPU und Online-/Reinforcement-Lernen zurückgestellt, nicht grundsätzlich verworfen. Folge: kein Qualitätsversprechen allein aufgrund sinkenden Aktionsfehlers. [Versuche und Zahlen](../../dev/docs/bolo-learning.de-DE.src.md).

## D05 – Native Messaging zusätzlich zur Browser-KI (16.12.2026, umgesetzt als Beta)

Ausgangslage: lokaler Dienst soll aus öffentlichen Spielseiten bedienbar sein. Entscheidung: Erweiterung mit expliziter Tabfreigabe und fest registriertem Host; Browser-KI erhalten. Allgemeine ungeschützte lokale HTTP-Schnittstelle nicht eingesetzt. Grund: kontrollierter Verbindungspfad ohne offenen Port. Folge: separate Dienstinstallation, Store-/Entwickler-ID und native Registrierung müssen zusammenpassen. [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md).

## D06 – Separate Erweiterungsversion (16.12.2026, umgesetzt)

Ausgangslage: Dienst und Erweiterung ändern sich unabhängig. Entscheidung: eigenes RELEASES.json für Chrome; Framework/Dienst und Protokoll separat versionieren. Gleichschaltung aller Versionsnummern verworfen. Konsequenz: Beta-Artefakte müssen beide Produktversionen ausweisen; GitHub-Release ist keine Store-Freigabe.

## D07 – Private Konzepte getrennt teilen (16.12.2026, umgesetzt)

Ausgangslage: Zusammenarbeit an internen Konzepten trotz öffentlichem Repository. Entscheidung: getrenntes privates Repository mit expliziter Dateifreigabe und eigenen Gulptasks. Ein vermeintlich privater Unterordner im öffentlichen Git bietet keinen Schutz. Konsequenz: private Inhalte nicht in öffentlichen Export aufnehmen; Zugang gesondert verwalten. [Privatablauf](../../dev/docs/private-concepts.de-DE.src.md).

## D08 – Repository als anbieterunabhängiges Gedächtnis (17.12.2026, umgesetzt)

Ausgangslage: lange Chats und Werkzeugwechsel verlieren Kontext; Statusabsätze widersprechen späteren Erweiterungen. Entscheidung laut Entwicklerauftrag: AGENTS.md als Regelquelle, docs/ai als navigierbares Gedächtnis, dünne CLAUDE-/GEMINI-Verweise. Alternativen vollständige Regelkopien je Anbieter und alleinige Chat-Memory verworfen: Drift und Anbieterabhängigkeit. Bestehende Fachquellen bleiben maßgeblich. Operative Wissensdateien werden direkt deutsch gepflegt, ohne doppelte Übersetzungsquellen. Folge: Pflege ist Definition of Done; reine Dokumentationskonsolidierung erhöht keine unveränderte Laufzeit-/Erweiterungsversion.

## D09 – Plattformen und offizielle Engine-Integrationen (17.12.2026, Zielarchitektur beschlossen)

Quelle: Entwicklungsauftrag dieses Datums, Bestandsprüfung `7d2c2ac`, [Integrationskonzept](INTEGRATION_CONCEPT.md). D03 bleibt für die Reihenfolge Bolo vor Verallgemeinerung gültig; seine Beschränkung von Unity auf eine reine Gegenprobe ist durch den neuen Auftrag überholt. Unity und Unreal erhalten geplante offizielle Bindungen mit identischem Fachvertrag und unabhängigem Beispiel. Windows x64, macOS ARM64 und Linux x64 sind gleichberechtigte Build-/Testziele. Gemeinsame ESM-/Node-Basis verwendet vorhandenen Dispatcher, Gate und Transporte; ein Sprachwechsel ist ohne belegten Bedarf nicht vorgesehen und wurde nicht durch Benchmarks bewertet. Externe Prozesse gehen einer C-ABI voraus. Native Messaging bleibt Browserbrücke, keine Pflicht für native Spiele. Folge: Fähigkeiten, Versionen, Remote-Autorisierung und Reproduzierbarkeitsgrade vor Umsetzung konkretisieren; bestehende 0.2.0-Verträge und Bolo-Funktionen erhalten. Noch keine neuen Laufzeitfunktionen umgesetzt.

## D10 – Community-Aufbau parallel zur Entwicklung (17.12.2026, Planung beschlossen)

Quelle: ergänzender Community-Auftrag, [Community-Plan](COMMUNITY_PLAN.md). Frühe Bolo-/Python-/Replay-Ergebnisse dienen bereits als Einstieg; fertige Unity-/Unreal-Pakete sind keine Voraussetzung für erste Tester oder Vorstellung. Kommunikationsanlässe werden an technische Abnahmen gebunden, nicht an erfundene Termine oder Wachstum. Bestehende Dokumentation, Lizenzquellen und möglichst wenig zusätzliche Infrastruktur verwenden. Personen-/Projektfreigaben und interne Anwendungsfälle bleiben privat. Folge: konkrete Aufgaben C1–C5, datensparsame Kennzahlen, prüfbare Freigabepakete; keine Kontaktaufnahme oder Veröffentlichung durch den Dokumentationsauftrag.

## D11 – Bolo-Referenzlauf über vorhandenen REST-Vertrag (17.12.2026, lokal umgesetzt)

Quelle: Umsetzungsauftrag und `dev/tests/bolo-reference.test.mjs`, Entwicklungsstand 0.19.0. Der Starter verwendet unverändert Bolo-Adapter, AIGCF-Listen/Gate und Python-Challenge; ein kleiner Python-Port des bestehenden Tracking-Bots wird gegen dessen JavaScript-Aktionen geprüft. Zwei frische Sitzungen werden separat verifiziert und ohne ausschließlich ihre Wandzeitfelder verglichen; Originalreplays bleiben unverändert. Damit kann T1 ohne vorgezogenen allgemeinen Prozessagenten oder neuen Spielvertrag erprobt werden. Grenzen: privilegiertes bekanntes Übungsprofil, lokale Engine-/Runtimekennung, kein Trainingsdatensatz und kein Browserreplayformat. Der erforderliche Adapter ist in der öffentlichen Bolo-Spielausgabe noch nicht enthalten; externer Einstieg bleibt deshalb gesonderte Abnahme. Keine Spielquellen in AIGCF übernehmen.

## D12 – Getrennte, inhaltsgebundene Testerpakete (17.12.2026, lokal umgesetzt)

Quelle: Auftrag zum externen Installationsweg, `dev/tools/tester-kit.mjs`, `dev/tools/tester-bundle.py` und Installationstest. AIGCF wird ausschließlich aus seiner öffentlichen Freigabeliste verpackt, der vollständige Referenzadapter separat aus `dev/tester-bolo-files.json`. Originale Bolo-Quellen und Rechtehinweise bleiben unverändert; nur die ausgelieferte Bolo-Lockdatei erhält den konkreten AIGCF-Verweis. Ausgabe außerhalb beider Quellprojekte. Ein gemeinsames Manifest bindet Archive und Installer per SHA-256; feste ZIP-Metadaten ermöglichen identische Wiederholungsbauten. Der Installer verwendet neue Ziele, gesperrte Pfadgrenzen und vorhandene npm-Lockdateien ohne Installationsskripte. Automatische Downloads von Spielquellen und erfundene Release-URLs sind nicht vorgesehen. Folge: prüfbarer lokaler Bezugssatz, aber keine Veröffentlichung oder Übertragungsfreigabe. Die Hashliste ersetzt keine vertrauenswürdige Übergabe oder Signatur.

## D13 – Spielbezogene Eingabeprofile vor der Physik (17.12.2026, lokal implementiert)

Quelle: Nutzerbeobachtung sprunghafter Oxyd-KI-Mausimpulse und anschließende Präzisierungen: analog/quasianalog, einstellbar je Spiel, natürlich wirkend, Presets bis stark eingeschränkt, getrennte Tasten-/Rad-/Touchgrenzen und mögliche Replay-Ableitung. AIGCF liefert Rechenbausteine und Replay-Metadaten, das Spiel legt Einheiten und Parameter fest. Keine künstliche Ballbewegung, keine Zufallsfehler. Digitale Eingaben werden nach der späteren Präzisierung zeitlich begrenzt, aber nicht analog geglättet. Replay-Kandidaten werden offline mit Herkunft und offenen Parametern erzeugt; kein automatisches Umstellen eines Standards. Oxyd bindet das installierte Modul reproduzierbar ein und erhält ein eigenes Profil. Details und Abnahmen: [Fachquelle](../../dev/docs/input-profiles.de-DE.src.md).

## Pflege weiterer Entscheidungen

ID, Datum, Status, Ausgangslage, Entscheidung, Begründung, tatsächlich geprüfte Alternativen, verworfene Ansätze, Folgen und Belege ergänzen. Umfangreiche ADRs bei Bedarf separat ablegen; noch kein zusätzlicher ADR-Ordner erforderlich.

## D14 – Vektorgrenze und sichtbare Kalibrierung (17.12.2026)

Bestehende euklidische Grenze für zweidimensionalen Betrag und Änderung beibehalten: kein diagonales Mehrbudget und keine durch komponentenweises Abschneiden verfälschte Richtung. Quelle: AnalogAxis sowie neue Rotations-/Touchtests. Gemeinsame Achseneinheiten vorausgesetzt; Hardwaregeometrie und unabhängige Kanäle bleiben spielbezogen. Sichtvergleich separat in Oxyd, neun verifizierte Replays. Nutzerurteil favorisiert bisheriges strongly_limited als natürlichen Oxyd-Kandidaten; noch keine Profiländerung oder globale Übertragung.

## D15 – Oxyd-Profil 2 und Veröffentlichung (17.12.2026)

Ausdrücklicher Nutzerauftrag: bisheriges strongly_limited wird natürlicher Oxyd-Standard, übrige Presets relativ dazu staffeln; vorhandene Replays erhalten; veröffentlichen und NAS sichern. Umsetzung ausschließlich spielbezogen, gemeinsame AIGCF-Multiplikatoren unverändert. Historische Spielprofile und gepinnter Prüflauf bleiben getrennt. Bestehende Lösungsnachweise ausdrücklich Profil 1 zugeordnet; reduzierte Kraft ist keine Garantie gleicher Botleistung.

## D16 – Technische Schnittstellen nach Bot-Abnahme (17.12.2026)

Quelle: Nutzerauftrag und Präzisierung in diesem Arbeitsschritt. Weiterarbeit bedeutet die technische Roadmap, nicht vorrangig Community-Vorlagen. Implementiert: lokaler versionierter Prozesskanal mit vorhandener Gate-/Adaptersemantik, keine zweite Spieluhr oder Sitzungsverwaltung. Neues Prozessprotokoll unabhängig von Replay 0.2.0. Vollständige Spielprofil-/Fähigkeitsaushandlung, Browserkopplung, Remote und Enginepakete bleiben getrennte nächste Abnahmen. Keine erneute Veröffentlichung aus der historischen Freigabe abgeleitet.

## D17 – Versionierte Profile und gesonderte Browserfreigabe (17.12.2026)

Quelle: Nutzerauftrag, gemeinsame Spielprofil-/Fähigkeitsschemas und anschließend authentifizierte Browserkopplung als Grundlage für Unity/Unreal umzusetzen. Implementiert: aigcf-game/1 getrennt vom unveränderten alten 0.2.0-Vertrag; shared Schema-Validator, JSON-Ausgaben und Rasterkonformität. Neue Browserfreigabe nur per lokaler Host-API, Bindung an Origin/Agent/Profil, Tickets einmalig und widerrufbar. Alter Loopback-Dienst bleibt browsergesperrt. Kein Programmstart durch frei gewählte Seitenparameter, kein automatisches Wiederverbinden. Diese direkte lokale Verbindung ergänzt die bestehende Native-Messaging-Beta. Echte Engine-/HTTPS-/Plattformabnahmen und Remote bleiben offen.

## D18 — Unity verwendet den vorhandenen lokalen Host (17.12.2026, implementiert)

Die erste C#-Bindung spricht aigcf-browser/1 über native ClientWebSocket mit lokal erteiltem Ticket. Damit bleiben Agentenregister, Fristen, Prozessaufsicht und derselbe Python-Bot beim vorhandenen Node-Host. Kein zweiter Supervisor in C#. Unity hält nur Szene/Schritte und verwirft veraltete Antworten. Zunächst exakter Profilvergleich für seedlose Host-Schritte, statt ungeprüfte allgemeine C#-Schema-/Replayunterstützung zu behaupten. UPM-Paket getrennt vom npm-Paket; JSON-Konformität und Lizenzen aus gemeinsamen Quellen. Quelle: unity/com.aigcf.integration und tatsächliche 2022.3.13f1-Engineprüfungen.

## D19 — Unity-GUI und Player separat nachweisen (17.12.2026, implementiert/abgenommen)

Quelle: Nutzerauftrag und vier tatsächliche GUI-Läufe unter Unity 2022.3.13f1/Windows, Entwicklungsstand 0.25.0. Editor-Tests ersetzen weder sichtbare Bedienung noch Standalone-Abnahme. Eigener Windows-x64-Mono-Build aus markiertem Testprojekt; derselbe Python-Bot und Profilvertrag bleiben unverändert. Exportiertes Raster-Diagnosejournal wird zusätzlich mit der unabhängigen JavaScript-Referenz rekonstruiert. Keine neue offizielle Replayversion oder implizite Plattformzusage; Web, IL2CPP und weitere Betriebssysteme brauchen eigene Nachweise. Lokale Rohbelege bleiben außerhalb der öffentlichen Freigabeliste.

## D20 — Unity-Web transportiert denselben C#-Vertrag (17.12.2026, implementiert)

Quelle: Web-Brücken-Auftrag, Unity 2022.3.13f1 und tatsächliche Edge/WASM-Abnahme. BrowserSocket/jslib übernimmt nur Browser-I/O, Timer und Download; CouplingConnection und GridWorld bleiben gemeinsame Prüfer/Regeln. Keine zweite Spielimplementierung oder Python-Kopie im Web. Tatsächliche Browser-Origin und vorhandene Tickets, kein nativer Origin-Header im Browser. Rasterdownload wird unabhängig in JavaScript rekonstruiert. Lokaler Server exportiert nur ausdrückliche Dateiauswahl und weist veraltete Quell-Fingerabdrücke zurück. Native IL2CPP-, HTTPS-, andere Browser-/OS-Abnahmen folgen separat; alter 0.2.0-Vertrag bleibt unverändert.

## D21 — Unreal als separates Quellplugin (17.12.2026, umgesetzt)

Quelle: [Unreal-Abnahme 0.27.0](../../dev/docs/unreal.de-DE.src.md) und `dev/tools/grid-host.mjs`. Unity und Unreal verwenden denselben lokalen Host und Python-Prozessvertrag. Unreal hält pro GameInstance eine Sitzung und bindet sie an die konkrete Welt. Zwei Commandlet-Prozesse trennen Asset-Erzeugung und Prüfung der tatsächlich gespeicherten Map. Die Entwicklungsfreigabe erlaubt im Unreal-Modulordner `Private` ausschließlich die sieben benannten C++-Implementierungen; interne Unterlagen und generierte Assets bleiben ausgeschlossen. Enginepakete gehören nicht ins npm-Archiv.

## D23 — Release-Einträge haben immer ein Datum (18.12.2026, verbindlich)

Quelle: Anzeige der Release-Historie und Korrektur vom 18.12.2026. Ein fehlendes `date` wird als „In Entwicklung“ gezeigt. Dieser Status ist unzulässig. Stamm- und Erweiterungs-`RELEASES.json` verlangen Datum und Uhrzeit. Fehlt ein eigener Zeitpunkt, wird die Zeit des vorherigen Eintrags plus eine Minute eingetragen. Das Datum allein belegt weder Commit, Push noch Store-Einreichung.

## D22 — Sichtbares Unreal-Spiel bleibt ein lokaler Nachweis (18.12.2026, umgesetzt)

Quelle: Editorlauf und verpacktes Windows-Spiel in 0.28.0. Die Beispielmap zeigt das Raster mit einem unbeleuchteten Material; der Agent und das Ziel sind getrennte Zellen. Die Kopplung startet erst in der laufenden Spielschleife, damit die vorhandene 10-Sekunden-Frist nicht während des Engine-Starts abläuft. Editor und verpacktes Spiel exportieren Diagnosejournale mit unterschiedlicher Plattformangabe. Die achte ausdrücklich freigegebene Private-Implementierung ist `AIGCFGridGameMode.cpp`. Erzeugte Assets, das Spiel und die Bilder bleiben lokal. PIE-Mehrfensterbetrieb ist damit nicht entschieden.

## D24 — Linux-x64-Abnahme unter WSL ersetzt macOS nicht (18.12.2026, abgenommen)

Quelle: Lauf auf diesem Rechner, Ubuntu 24.04.3 in WSL2, Node 22.19.0, Python 3.12.3, Playwright 1.62.1. Die Lockdatei wurde in einem eigenen Linux-Verzeichnis installiert. Prozesslebenszyklus, nativer Raster-Bot, headless Chromium auf Loopback und der Bolo-Prozesslauf bestanden. NSS und ALSA lagen nicht im System und wurden lokal entpackt, weil keine Administratorfreigabe vorlag. macOS ARM64 bleibt ohne Umgebung offen. Ein WSL-Lauf ist kein signiertes Linux-Installationspaket.

## D25 — Unreal-PIE mit zwei Fenstern unter einem Prozess (18.12.2026, abgenommen)

Quelle: `AIGCFPieAccept` und `npm run test:unreal-pie` in 0.30.0. Zwei PIE-Fenster teilen einen Editorprozess, besitzen aber getrennte GameInstances und Tickets. Die Demo-Autokopplung bleibt für `-game` und das verpackte Spiel; die PIE-Abnahme steuert die Sitzungen über den Editorbefehl. Zwei parallele `-game`-Prozesse ersetzen diesen Nachweis nicht. Live-Modus bleibt offen.

## D26 — Unity-Web HTTPS braucht WSS auf Loopback (18.12.2026, abgenommen)

Quelle: 0.31.0, lokales Self-Signed-Zertifikat und Edge mit `ignoreHTTPSErrors`. Eine HTTPS-Seite darf keine `ws://`-Kopplung öffnen. Deshalb akzeptiert `ListenBrowserCoupling` optionales TLS und liefert `wss://127.0.0.1`. Zertifikat und Schlüssel bleiben unter `.local/unity-web-https` und gehören nicht in den öffentlichen Export. Das ersetzt weder eine öffentliche CA noch fremd gehostetes HTTPS.

## D27 — Natives Windows-IL2CPP getrennt vom Mono-Player (19.12.2026, abgenommen)

Quelle: 0.32.0, Hub-Modul `windows-il2cpp` und vorhandene VS Build Tools mit MSVC. Mono- und IL2CPP-Player bleiben getrennte Ausgabeverzeichnisse und Owner-Marker. Abnahme steuert den Standalone-Player über dieselben Env-Variablen wie Unreal (`AIGCF_UNITY_URL`/`TICKET`/`EVIDENCE`/`RUNS`/`AUTOEXIT`) und prüft `GameAssembly.dll` sowie fehlendes `MonoBleedingEdge`. Ein fehlgeschlagener Hub-Install von Visual Studio Community blockiert den Build nicht, solange VC-Tools verfügbar sind.

## D28 — Live-Modus nutzt ausschließlich die Engine-Uhr (19.12.2026, abgenommen)

Quelle: 0.33.0, bestehender Kopplungsvertrag mit `mode: live` / `timeAuthority: engine`. Die Rasteraufgabe bleibt diskret; Live prüft Fristen und Steuerbarkeit, nicht identische Tickfolgen. Verspätete Antworten werden verworfen; fehlt eine frische Aktion, wendet der Adapter neutrales `stay` an. Kein zweiter Hosttakt. Unity und Unreal nutzen denselben Python-Bot und dieselbe Profil-ID.

## D29 — Fremde HTTPS-Seite koppelt weiter nur an Loopback-WSS (19.12.2026, abgenommen)

Quelle: 0.34.0, Unity-WebGL in Edge 159 auf `https://192.168.0.69`. Die Kopplung bleibt `ListenBrowserCoupling({ tls })` auf `127.0.0.1`; nur die Seiten-Origin und das Seitenzertifikat wechseln. HTTPS-Origins waren im Kopplungsvertrag bereits zulässig. Das ist kein Remote-Transport und keine öffentliche CA.

## D30 — Unity-Web in Playwright Firefox getrennt von Edge (19.12.2026, abgenommen)

Quelle: 0.35.0, Playwright Firefox 153 gegen lokales HTTP, Loopback-HTTPS/WSS und die LAN-HTTPS-Seite. Desktop-Firefox bleibt ein anderer Nachweis. Voraussetzung ist die Playwright-Firefox-Installation im Referenzprojekt, nicht die vorhandene Edge-Hilfe allein.

## D31 — macOS- und WebKit-Befunde ohne neuen Kopplungsvertrag (19.12.2026, umgesetzt und veröffentlicht)

Quelle: externer Prüfbericht zu AIGCF 0.35.0 auf macOS ARM64, Issue stone-cube#134. Fünf lokale Fehler, kein neuer Transport: Zertifikate außerhalb von Windows mit dem System-OpenSSL erzeugen; `BrowserConnection` akzeptiert Loopback-`wss:`; private Pfadprüfung beginnt an der aufgelösten Wurzel statt an `/var`; Skip-Nachweis über TAP; Oversize-Handshake mit längerer Startfrist. Das schließt T2.4 und Safari nicht ab. Bolo-Prozesslauf, echtes Safari und eine eigene Wiederholung auf macOS bleiben offen.
