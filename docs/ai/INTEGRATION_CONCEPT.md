# Plattformübergreifende KI-Anbindungen und offizielle Engine-Integrationen

Stand: 17.12.2026, Bestandsbasis `7d2c2ac` (AIGCF 0.18.0). Status: **verbindliche Zielarchitektur und Planung**, keine Zusage bereits verfügbarer Integrationen. Quelle: Entwicklungsaufträge vom 17.12.2026, Codeabgleich und die unten verlinkten Pflegequellen. Die Umsetzung erfolgt nach [Roadmap](ROADMAP.md); Architekturentscheidungen stehen in [DECISIONS.md](DECISIONS.md). Dieses öffentliche Konzept enthält keine unveröffentlichten Spielkonzepte.

## Bestand und Lücken

Fortschreibung 17.12.2026, Entwicklungsstand 0.19.0: Der lokale Python-/Bolo-Referenzlauf aus T1.2/T1.3 ist jetzt implementiert und geprüft, siehe [Schnellstart](../../dev/docs/bolo-quickstart.en-US.md). Er benutzt vorhandenen Loopback-REST, zwei frische Spielsitzungen und den vorhandenen Replayprüfer. Dies implementiert weder den allgemeinen Prozessagenten noch den neuen Protokollentwurf. Die folgende Bestandsmatrix bleibt die Ausgangserhebung von 0.18.0.

Fortschreibung 17.12.2026, Entwicklungsstand 0.22.0: T0.4/T2.1-Prozesskanal lokal umgesetzt; T2.3 mit Python-/Bolo-Doppellauf geprüft. Gemeinsame maschinenlesbare Prozesshüllen, Session-/Episodenbindung und Prozesslebenszyklus stehen in der [Fachquelle](../../dev/docs/process-agent.de-DE.src.md). Das ersetzt weder erweiterte Spielprofilschemas aus T0.3 noch Browserkopplung, Remote-Grenze oder Drei-Plattform-Abnahme. Die folgende Matrix bleibt historische Ausgangserhebung.

Fortschreibung 17.12.2026, 0.23.0: gemeinsame [Spielprofil-/Fähigkeitsschemas](../../dev/docs/game-profiles.de-DE.src.md) und [authentifizierte lokale Browserkopplung](../../dev/docs/browser-coupling.de-DE.src.md) sind implementiert. Native und Chromium-Python-Rasterreferenz bestehen denselben achtstufigen Konformitätsfall. Die folgende Matrix beschreibt weiterhin den historischen Bestand 0.18.0; neuere Teilabnahmen stehen in der Roadmap. Remote, öffentliche HTTPS-Zertifikate und echte Drei-Plattform-Abnahme bleiben offen; lokales Unity-Web HTTPS/WSS ist ab 0.31.0, LAN-HTTPS-Seite zu Loopback-WSS ab 0.34.0 und Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS ab 0.35.0 gesondert abgenommen.

„Vorhanden“ bezeichnet eingesehenen Code, keinen neu ausgeführten Plattformtest. Historische Abnahmen und heutige Prüfungen sind in der Übergabe getrennt. Bestehende Funktionen erweitern und wiederverwenden, nicht parallel neu entwickeln.

| Bereich | Tatsächlicher Stand | Verbindliches Ausbauziel / Lücke |
| --- | --- | --- |
| Vertrag und Fähigkeiten | Vorhanden: `src/contract.mjs`, `extended-contract.mjs`, `gate.mjs`, `protocol-version.mjs`; Replay-/Vertragsversion 0.2.0 | Versionen und optionale Fähigkeiten über Laufzeiten aushandeln; seedlose und Vektorprofile fehlen |
| Sitzungen, Aktionen, Ergebnisse | Vorhanden: `src/core.mjs`; Teilnehmer-/Raumbausteine in `multiplayer.mjs` | Einheitliche Zuordnung von Prozess, Teilnehmer und Episode über Verbindungen; keine zweite Sitzungsverwaltung |
| Zeit und Replays | Vorhanden: `solo-clock.mjs`, `protocol.mjs`, `practice-report.mjs`; Tickplanung, Export, Verifikation | Engineeigener Live-Takt und unterschiedliche Reproduzierbarkeitsgrade ausdrücklich vertraglich abbilden |
| REST, WebSocket, MCP | Vorhanden: `transport.mjs`, `proxy.mjs`, `stdio.mjs`; Loopback, Request/Response und Tick-Ereignisse | Autorisierte Remote-Verbindung und browserfähige Kopplung fehlen; heutige Tick-Ereignisse sind kein allgemeiner Beobachtungsstream |
| Python | Vorhanden: synchroner Standardbibliothek-REST-Client `python/aigcf/challenge.py` | Gemeinsame optionale Gymnasium-Anbindung, Prozessbeispiel und neue Profile; Spielräume bleiben im Adapter |
| JavaScript / TypeScript | Teilweise: ESM-Paket und BrowserAgent vorhanden, keine `.d.ts`-Bindung im geprüften Bestand | Konsolidiertes Browser-/Node-SDK und aus Verträgen abgeleitete Typen |
| Browser-Inferenz | Vorhanden: `browser-agent.mjs`, Bolo-Worker, CPU-Regeln und CPU-Modell | WASM und optionale GPU-Backends nach Messung, mit CPU-Rückfall; keine aktuelle GPU-Inferenz behaupten |
| Lokaler Agent | Teilweise: `native-agent.mjs` ist eine Seitenbrücke; `dev/pilots/bolo-native/host.mjs` führt festgelegte Bolo-Regeln/Modelle aus | Allgemeiner Prozess-Supervisor, CLI, Sitzungsisolation und drei Plattformpakete fehlen |
| Chrome / Native Messaging | Vorhandene Beta mit Tabfreigabe und binär gerahmtem JSON; Windows-Installer | Bestehende Verbindung in gemeinsamen Agenten einordnen; unabhängige native Direktverbindung; Firefox später |
| Training | Vorhanden: Bolo-Aufnahme, Replayprüfung, Datensätze, Offline-Training, Worker-Parität unter `dev/tools/bolo-learning*` | Übertragbare Metadaten, SDK-Ablauf und vergleichbare externe Inferenz; keine universelle Trainingsplattform |
| Unity / Unreal | Geplant: keine Unity-Paket-, C#-, Unreal-Plugin- oder C++-Implementierung im Repository | Offiziell von AIGCF gepflegte Integrationen und gemeinsame Referenzaufgabe; keine Herstellerzertifizierung zugesagt |
| Buildmatrix | Windows-Beta konkret: `dev/native-runtime.json`, `native-beta.mjs`, `bolo-native-setup.mjs`; kein `.github`-Workflow vorhanden | Automatisierte Builds und echte Laufzeittests auf allen drei Zielsystemen |

Maßgebliche Detailquellen: [Migration](../../dev/docs/migration.de-DE.src.md), [Transporte](../../dev/docs/transports.de-DE.src.md), [Python](../../dev/docs/python.de-DE.src.md), [Timing](../../dev/docs/timing.de-DE.src.md), [Bolo-Pilot](../../dev/docs/bolo-pilot.de-DE.src.md), [Training](../../dev/docs/bolo-learning.de-DE.src.md), [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md). Versionsgebundene Einführungsberichte bleiben historisch; der aktuelle Bestand ist oben zusammengeführt.

## Zuständigkeiten und gemeinsamer Vertrag

Spieladapter übersetzen Enginezustand und erlaubte Eingaben. KI-Anbindungen liefern Entscheidungen. Transporte übertragen Nachrichten. Der Challenge-Dienst besitzt Sitzungen, Gate, Budgets, Journal und Auswertung. Der lokale Agent betreibt und verbindet diese Komponenten und beaufsichtigt Prozesse; er erfindet keine zweite Fach-API. Direkte Browser-KI bleibt ohne lokalen Dienst nutzbar.

Der folgende Protokollentwurf ist fachlich verbindlich; Feldnamen, neue Schemaversionen und Wire-Formate sind vor Implementierung in den vorhandenen Registern mit Konformitätsfällen zu konkretisieren. Die Tabelle definiert keine heute aufrufbaren neuen Endpunkte.

| Vertragsbereich | Bestehende Grundlage | Festzulegende Erweiterung und Verhalten |
| --- | --- | --- |
| Fähigkeiten und Versionen | Deskriptor, `capabilities`, Protokollversion | Schnittmenge angebotener/benötigter Versionen und Schema-IDs wählen; fehlende Pflichtfähigkeit vor Sitzungsstart ablehnen; unbekannte Optionen nicht still akzeptieren |
| Sitzungen und Teilnehmer | `create`, `close`, Gate, Mehrspielerbausteine | Verbindungsidentität, Teilnehmerrecht und Episode getrennt zuordnen; Wiederverbindung verleiht keine Rechte |
| Beobachtungen, Aktionen, Ereignisse | `observe`, `step`, `sequence`, Tick-Ereignisse | Versionierte Datenprofile, Einheiten, Wertebereiche, Tick-/Episodenbezug, bestätigte tatsächlich angewendete Aktionen; keine Engineobjekte im Kern |
| Episoden | `create`, `reset`, `result`, `close` | Start, abgeschlossen/abgebrochen und Ergebnis eindeutig; Reset nur bei Fähigkeit; neue Episode entwertet alte Aktionen |
| Zeit und geplante Eingaben | `timing`, `atTick`, `clock` | Genau eine Zeitautorität; Simulationszeit, Schrittzähler, Wandzeit und Laufzeitlatenz getrennt; verspätete Eingaben nach deklarierter Profilregel ablehnen oder neutral behandeln |
| Seed und Reproduzierbarkeit | `spec`, `division`, Seed und Engineversion | Seed optional nur in neuem Profil; Umgebung, Zufallsquelle und Nachweisgrad angeben, kein Dummy-Seed |
| Replay, Journal, Diagnose | `export`, `verify`, `report`, Replay-Log | Spielreplay, Befehlsannahme/-ausführung und Diagnose unterscheiden; Abbruch, Herkunft, Schema, Versionen und Prüfumfang nachvollziehbar speichern |
| Abbruch, Timeout, Stoppen | Proxy-Fristen, Gate-Stopp, BrowserAgent-Generationen | Verbindungsausfall beendet Steuerberechtigung nach deklarierter Frist; keine automatische Wiederholung unsicher ausgeführter Aktionen, kein automatischer Bot-Neustart |

Live-Betrieb, kontrollierter Schrittbetrieb, Reset, beschleunigtes Training und Betrieb ohne Darstellung sind unabhängige Fähigkeiten. Ein Live-Spiel ohne Reset ist zulässig. Agentenpause garantiert keine Spielpause. Ein Engineadapter entscheidet über neutrale Eingaben und Einmalaktionen; ein zweiter Hosttakt über einer laufenden Engine ist unzulässig.

Kompatibilität: 0.2.0 mit positiven diskreten Ticks, Seed und PNG/Raster-Beobachtungen bleibt bedienbar. Vektoren und seedlose Profile benötigen ausdrücklich versionierte Erweiterungen; geschlossene Schemas nicht durch freie Zusatzfelder umgehen. Paket-, Replay-/Vertrags-, MCP-, Erweiterungs- und Modellversionen getrennt halten. Alte Replays behalten ihren ursprünglichen Prüfervertrag. Neue Bindungen verwenden gemeinsame Schemas und Testvektoren, statt unabhängige Verträge zu pflegen.

## Lokaler Agent, Plattformen und Sicherheit

Entscheidung: gemeinsame JavaScript-ESM-/Node-Codebasis auf Grundlage des bestehenden Hosts, Dispatchers und der Transportmodule. So bleiben vorhandene Semantik, Tests und µGulp-Werkzeuge nutzbar. Ein Neuaufbau in Rust, Go oder C++ ist ohne belegten Bedarf nicht vorgesehen; die Auswahl ist keine Leistungsbenchmark-Aussage. Plattformabhängige Installation, Prozessgruppen und Signierung werden gekapselt. Endnutzerpakete enthalten eine fixierte geprüfte Laufzeit samt Lizenzen und ausführbarem Einstieg; sie benötigen keinen Entwicklungscheckout. Packaging-Technik und Signierung sind vor Freigabe auf jedem Zielsystem zu validieren.

| Gleichberechtigtes Buildziel | Geplantes Artefakt | Heutiger Nachweis |
| --- | --- | --- |
| Windows x64 | EXE-Einstieg und Installationspaket | Bolo-Beta mit `node.exe` und CMD-/PowerShell-Installation; kein allgemeiner Agent-EXE-Einstieg |
| macOS ARM64 | Ausführbares Programm, optional App-Paket | Kein Agentenpaket oder Laufzeittest nachgewiesen |
| Linux x64 | Ausführbares Programm und Installationspaket | 18.12.2026, Ubuntu 24.04.3 in WSL2, Node 22.19.0: saubere Installation aus der Lockdatei, Prozesslebenszyklus, nativer Raster-Bot, headless Chromium auf Loopback und Bolo-Prozesslauf mit 323 Ticks. Kein Installationspaket und kein macOS-Nachweis |

Alle drei Ziele sind ab Phase 2 verpflichtend. Ein Windows-Prototyp allein schließt die Phase nicht ab. Weitere Architekturen erst nach Bedarf. CI muss Build, Paketprüfung, Start/Stop, Prozessabsturz, parallele Sitzungen und Bolo-/Bot-Lauf je Ziel erfassen; Cross-Compilation ersetzt keinen Zielsystemtest. Betriebssystem-, Browser-, Laufzeit- und später Engineversionen in einer geprüften Kompatibilitätsmatrix festhalten, nicht vorweg zusagen.

Der Agent startet nur lokal konfigurierte, ausdrücklich freigegebene Programme mit festen Argumentlisten ohne Shellauswertung. Webseiten dürfen weder Dateipfade noch Befehle auswählen. Sitzungen erhalten getrennte Prozesszuordnung, Arbeitsdaten, Budgets und Logs; keine fremden Prozesse pauschal beenden. Das ist logische Isolation, keine behauptete Betriebssystem-Sandbox. Nicht vertrauenswürdiger Code benötigt eine zusätzlich spezifizierte Isolation.

CLI und gemeinsamer Stoppschalter widerrufen Eingaben zuerst, schließen Sitzungen geordnet und beenden nur eigene Kindprozesse nach begrenzter Schonfrist. Absturz, EOF, ungültige Frames, blockierter Prozess und verspätete Antworten werden protokolliert. Prozessstarts, Reparatur und Wiederverbindung starten keinen Bot ohne ausdrückliche Freigabe. Logs und Replays bleiben standardmäßig lokal, sitzungsbezogen und ohne Zugangsdaten.

Neue lokale Netzverbindungen binden standardmäßig Loopback und verlangen Authentifizierung oder explizite Kopplung, pro Sitzung begrenzte Rechte und widerrufbare Freigabe. Browser-Origin und tatsächlichen Host prüfen; CORS allein ist keine Authentifizierung. Der bestehende Loopback-Transport wird nicht durch Entfernen der Origin-Prüfung geöffnet. Aktuell existiert dort kein allgemeiner Anmeldedienst. Remote-Betrieb benötigt eine separate opt-in Transport-/Hostinggrenze mit TLS, Identitätsprüfung, Autorisierung, Ressourcenlimits und dokumentiertem Abbruchverhalten; bloßes Binden an alle Interfaces ist keine Umsetzung.

## Schnittstellen und Laufzeiten

| Priorität | Verwendung und geplante Ergänzung |
| --- | --- |
| WebSocket | Laufender Zustands-/Aktionsaustausch; bestehende Operationen übernehmen, begrenzte Warteschlangen, Flusskontrolle und Fristen definieren |
| REST | Verwaltung, Fähigkeiten, Ergebnisse und abrufbare Daten; vorhandene Endpunkte und Berechtigungen erhalten |
| stdin/stdout | Externe sprachunabhängige KI-Prozesse zuerst; versioniertes begrenztes JSON-Nachrichtenformat, Handshake, Korrelation und EOF-Regeln spezifizieren; stderr für Diagnose |
| Python / Gymnasium | Bestehenden REST-Client erhalten; Gymnasium als optionale Abhängigkeit/Bindung, Räume und Reward im Spielprofil; Reset-/Step-Voraussetzungen prüfen, nicht für jedes Live-Spiel vortäuschen |
| JavaScript / TypeScript | Browser- und Node-Einstieg dokumentieren, gemeinsame Typen aus Vertragsquelle; Worker, WASM und GPU sind austauschbare KI-Backends |
| MCP | Untersuchung, Steuerung und Auswertung über bestehendes Register; kein alleiniger Kanal für zeitkritische Regelkreise |
| CLI / µGulp | Automatisierte Läufe, Replayprüfung, Status und Stoppen; CLI liefert maschinenlesbare Ergebnisse und Exitcodes, µGulp ruft dieselbe Implementierung auf |

Das externe Prozessprotokoll ist weder MCP-stdio noch das binär gerahmte Chrome-Native-Messaging-Protokoll. Ein Brückenmodul übersetzt nur Transporthüllen, nicht Spielsemantik. Chrome-Beta und Tabfreigabe bleiben kompatibel; Native Messaging ist für die Browseranbindung wegen des bestehenden kontrollierten Pfads vorgesehen. Native Spiele verbinden direkt zum Agenten oder autorisierten entfernten Dienst, ohne Browsererweiterung. Firefox folgt später mit eigener Registrierung und Abnahme. DLL/dylib/so als C-ABI erst bei konkret gemessenem Integrationsbedarf; externe Prozesse sind der erste Weg.

Schnelle Regelkreise verwenden lokale Verarbeitung und bereits mögliche Aktionssequenzen; gebündelte Aktionen behalten Zielzeit, Reihenfolge und Abbruchgrenzen. Latenz, Warteschlangengröße und verlorene Fristen messen, keine unbeschränkte Pufferung. WASM oder GPU erst nach Vergleich von CPU, Kaltstart, Speicher, Laufzeit und Geräteabweichungen auswählen.

## Offizielle Unity- und Unreal-Integrationen

Beide Integrationen liefern denselben fachlichen Vertrag: Fähigkeiten, Beobachtungen/Aktionen/Ereignisse, Teilnehmer, Episoden, Ergebnisse, Zeit, Replay, Diagnose und Stoppen. Engine- und SDK-Versionen werden vor Implementierung festgelegt und in CI überprüft. „Offiziell“ bezeichnet Pflege und Konformitätsverantwortung durch AIGCF, keine bereits erfolgte Store-Verteilung.

Unity: installierbares Paket mit C#-API, Komponenten, Inspector-Konfiguration, Schema-/Profilbindung, Verbindung zum Agenten oder Remote-Dienst, Episodenverwaltung, Beispielszene und Anleitung. Enginezugriffe werden im passenden Enginekontext ausgeführt; Netzwerkcallbacks ändern nicht unmittelbar Spielobjekte. Kontrollierte Schritte und Betrieb ohne Darstellung werden nur angeboten, wenn der konkrete Adapter sie unterstützt. Native Builds verwenden eine direkte Verbindung. Web-Builds erhalten eine Browser-/JavaScript-Brücke und gesonderte Transport-, Origin- und Fähigkeitsprüfung; lokale Prozessstarts sind keine Web-Build-Funktion. Browsernetzwerke unterscheiden sich von nativen Sockets, siehe [Unity Web Networking](https://docs.unity3d.com/cn/2023.2/Manual/webgl-networking.html), geprüft am 17.12.2026; diese Quelle legt keine unterstützte AIGCF-Engineversion fest.

Unreal: installierbares Plugin mit C++-API, Blueprint-Knoten, Actor Components für Spielzuordnung und einem GameInstance-bezogenen Sitzungs-Subsystem als Entwurf. Weltwechsel und parallele Editor-Spielinstanzen müssen Sitzungen sauber trennen; Eingaben werden im Spielkontext angewendet. Live-Modus, optionaler Schritt-/darstellungsfreier Betrieb, Ergebnisse, Replay und Diagnose folgen demselben Vertrag wie Unity. Beispielprojekt und Anleitung gehören zum Paket. Die Subsystem-Wahl nutzt verwaltete Lebenszyklen und Blueprint-Zugang gemäß [Epic: Programming Subsystems](https://dev.epicgames.com/documentation/en-us/unreal-engine/programming-subsystems-in-unreal-engine), geprüft am 17.12.2026; konkrete Engineversion und Threadanbindung bleiben Abnahmearbeit.

Ein vorgesehener interner Anwendungsfall wird ausschließlich im privaten Konzept gepflegt. Kein Zugriff auf dessen Quellen ist Voraussetzung: Zuerst eigenständige Beispiele bauen, keine fremden Spielquellen voraussetzen oder ändern.

### Gemeinsame Referenzaufgabe (ab 0.23.0 lokal; Unity ab 0.24.0, Unreal ab 0.27.0)

Eine kleine diskrete Rasteraufgabe ohne Enginephysik: Ein Agent bewegt einen Marker auf einem 5×5-Feld von (0,0) nach (4,4). Beobachtung: Position, Ziel, Feldgrenzen, Episode und Schritt. Aktion: stillstehen oder ein Feld in vier Richtungen; Randbewegung bleibt am Rand. Erfolg beim Ziel, Abbruch nach 40 Schritten; Ergebnis enthält Erfolg und Schrittzahl. Optionaler Seed variiert später Starts, der feste Basisfall braucht keine vorgetäuschte Zufälligkeit. Darstellung gehört nur zur Szene.

Ein externer Python-Referenzbot bewegt zuerst entlang der ersten, dann der zweiten Achse und erreicht im Basisfall nach acht angewendeten Aktionen das Ziel. Unity und Unreal normalisieren ihre Koordinaten im Adapter. Derselbe Bot und dasselbe versionierte Aufgabenprofil müssen unverändert funktionieren; nur Adapter und Verbindungskonfiguration unterscheiden sich. Profilname grid-navigation/1 und maschinenlesbare Schemas samt Konformitätsvektor sind ab 0.23.0 vorhanden. Das Profil ist wegen der Vektorbeobachtung keine bereits gültige 0.2.0-Sitzung.

Konformitätsfälle: identische acht Aktionen und Ergebnisse im kontrollierten Modus; Randaktion; Reset nur bei angebotener Fähigkeit; veraltete Aktion nach Reset; fehlende Pflichtfähigkeit; falsche Version; Abbruch/Stoppen; Prozessverlust; zwei parallele Sitzungen. Live-Modus prüft Fristen und Steuerbarkeit separat und verspricht keine identischen Tickfolgen. Ein erfolgreicher Vergleich dieser diskreten Aufgabe beweist keinen Determinismus beliebiger Enginephysik.

## Reproduzierbarkeit, Daten und Nachweise

Jedes Profil weist separat aus: echtzeitfähig, kontrolliert schrittweise, ohne Darstellung, reproduzierbar innerhalb einer definierten Umgebung und plattformübergreifend reproduzierbar **nur bei Nachweis**. Engineversion, Physikmodus, Zeitschritt, Zufall, Plattform, Adapter und Schema gehören zum Nachweis. Replay kann je nach Profil exakt verifiziert, mit deklarierter Toleranz verglichen oder nur als Aufzeichnung ausgewertet werden. Fehlende Verifizierbarkeit ist kein erfolgreicher exakter Replaytest.

Trainingsdaten enthalten Herkunft, Version, Freigabe, Transformationen und tatsächliche Beobachtungs-/Aktionspaare. Replay, Datensatz und Modell getrennt versionieren. Ganze Episoden vorab in Training, Validierung und Test trennen; Modell auf Validierung einfrieren, Testdaten nicht zur Auswahl verwenden. Browser- und externe Inferenz mit gleichem Modell, Schema und Fällen auf Aktionsabweichung, Ergebnis, Latenz und Abbrüche vergleichen. Historische Bolo-Ergebnisse wiederverwenden, nicht als universelle Qualität oder neue Messung ausgeben.

## Lokaler Unity-Stand 0.24.0

Die oben genannte Planung erhält eine erste Implementierung: UPM/C#-Paket, profilgebundene native Kopplung an den vorhandenen Host, Raster-Beispielszene, unveränderter Python-Bot und gemeinsame positive/negative Konformitätsvektoren. Editor 2022.3.13f1 auf Windows tatsächlich kompiliert und in Edit-/Play-Mode geprüft. Ab 0.25.0 sind grafische Bedienung und Windows-x64-Mono-Player mit vier unabhängig verifizierten Diagnosejournalen abgenommen. 0.26.0 ergänzt eine echte lokale HTTP-WebGL-/IL2CPP-Abnahme in Edge mit demselben Python-Bot und unabhängig geprüften Replaydownloads. T4 bleibt für öffentliche HTTPS-Zertifikate, weitere Plattformen und offizielle Replaydienste teilweise offen. Lokales HTTPS/WSS ist ab 0.31.0, natives Windows-IL2CPP ab 0.32.0, Live-Modus ab 0.33.0, LAN-HTTPS-Seite zu Loopback-WSS ab 0.34.0 und Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS ab 0.35.0 gesondert abgenommen. Details und reproduzierbare Befehle in der [Unity-Fachquelle](../../dev/docs/unity.de-DE.src.md).

## Unreal-Teilabnahme 0.27.0 und 0.28.0

Das [Unreal-Plugin](../../dev/docs/unreal.de-DE.src.md) realisiert den geplanten GameInstance-Ansatz mit C++ und Blueprint. UE 5.8.4 unter Windows x64 führte am 17.12.2026 zwei kopflose Rasterläufe mit kompiliertem Graphen, demselben Host und unverändertem Bot aus. Weltwechsel und getrennte Sitzungen wurden in Testwelten geprüft. Am 18.12.2026 wiederholten das sichtbare Editor-Spiel und das verpackte Windows-Spiel jeweils zwei Episoden und speicherten ein gerendertes Bild. Am selben Tag startete die PIE-Abnahme mit zwei Fenstern unter einem Prozess und getrennten GameInstance-Sitzungen. Die Diagnosejournale bleiben mit den gespeicherten Unity-Web-Läufen fachlich vergleichbar. Live-Modus ab 0.33.0 lokal mit Engine-Uhr geprüft. Kein Nachweis für weitere Plattformen.
