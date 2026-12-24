# Architektur und Implementierungsstand

Basis: Paket/Dienst 0.36.0 (22.12.2026), Chrome-Erweiterung 0.2.4, Replay-/Vertragskern 0.2.0. **Implementiert** bedeutet vorhandener Code; es ersetzt keinen aktuellen End-to-End-Test.

Verbindliche Weiterentwicklung seit 17.12.2026: [Integrationskonzept](INTEGRATION_CONCEPT.md) mit Codeabgleich, Protokollentwurf, Plattformmatrix und offiziellen Unity-/Unreal-Zielen; Umsetzung und Community-Abhängigkeiten in der [Roadmap](ROADMAP.md). Die nachstehende Tabelle beschreibt weiterhin den Ist-Stand.

## Komponenten

| Bereich | Status | Verantwortlichkeit und maßgebliche Quelle |
| --- | --- | --- |
| Situationsimport | Lokal implementiert, Format vorläufig | `situation.mjs`, `situation-json.mjs`, `situation-file.mjs`: strenge JSON-/Ziel-/Integritätsprüfung und expliziter Dateiimport; keine Spielausführung, HTTPS oder Restore. [Vertrag](../../dev/docs/situations.de-DE.src.md) |
| Eingabeprofile | Lokal implementiert | `input-limits.mjs`: getrennte Achsen-, Tasten-, Rad-/Touchgrenzen, Presets und Offline-Kandidaten; optionale Replay-Profilbindung. [Konzept und Spielgrenzen](../../dev/docs/input-profiles.de-DE.src.md). Oxyd-Profil im Spieladapter, keine pauschalen Bolo-/Enginewerte |
| Sitzungen und Dispatcher | Implementiert | `src/core.mjs`: serialisierte Spieloperationen, Adapterzustand und Lebenszyklus; [Migration](../../dev/docs/migration.de-DE.src.md) |
| Befehlsregister, Gate, Schemas | Implementiert | `src/contract.mjs`, `extended-contract.mjs`, `gate.mjs`: erlaubte Operationen, Profile, Eingabeprüfung und Berechtigungsentzug |
| OpenAPI | Implementiert | Aus den Verträgen erzeugte OpenAPI 3.1.1; kein unabhängig handgepflegter zweiter Vertrag |
| REST/WebSocket | Implementiert, lokal | `src/transport.mjs`, `proxy.mjs`; Loopback, REST unter `/v1`, WebSocket `/v1/ws`; [Transportvertrag](../../dev/docs/transports.de-DE.src.md) |
| MCP | Implementiert | `src/stdio.mjs`, Werkzeuge aus Register; stdout nur Protokoll; gleiche Sitzungen wie REST/WS |
| Python-SDK | Implementiert | Synchroner REST-Client, Standardbibliothek; generierte Befehle/Version; [Python](../../dev/docs/python.de-DE.src.md) |
| Bolo-/Python-Referenzlauf | Lokal implementiert und geprüft | `npm run example:bolo`: eigener Loopback-Dienst, zweimal Tracking-Bot, Ergebnis, Originalreplays und Verifikation; [englischer Schnellstart](../../dev/docs/bolo-quickstart.en-US.md). Vollständiger lokaler Bolo-Adapter erforderlich; kein allgemeiner Prozessagent |
| Externe Testerpakete | Lokal vorbereitet und installiert | `tester:prepare`: getrennte AIGCF-/Bolo-ZIPs, feste Zeit-/Dateimetadaten, Hashinventar, neues Installationsziel und bestehender Referenzlauf; [Installationsweg](../../dev/docs/tester-install.en-US.md). Ausgabe außerhalb beider Quellprojekte, keine Veröffentlichung oder unabhängige Nutzerabnahme |
| Gymnasium | Hostbezogen / teilweise | Spielräume und Wrapper verbleiben in den Spielprojekten; kein allgemeines AIGCF-Gymnasium-SDK |
| Echtzeit und Zeitmessung | Implementiert | `src/solo-clock.mjs`; adapterdefinierte Eingabeteilung und neutrale Aktionen, genau eine Zeitautorität; [Timing](../../dev/docs/timing.de-DE.src.md) |
| Replays und Vorhersage | Implementiert für unterstützte Profile | Export, Nachspielen, Prüfsummen, isolierte Forschungsvorhersagen; universelle Replay-/Trainingsdaten-API noch offen |
| Kurse, Ranglisten, Heatmaps | Gemeinsame Bausteine implementiert | `courses`, `course-challenge`, `leaderboard`, `rankings`, `heatmap`; öffentliche Wettbewerbsplattform, Identitäten und Serverbetrieb bleiben Hostaufgaben |
| Multiplayer | Kern implementiert | `src/multiplayer.mjs`: Raumablauf und Matchprüfung; allgemeine kooperative KI-Partner noch geplant |
| Browseragent | Implementiert | `src/browser-agent.mjs`: Worker-Lebenszyklus, Fristen, Generationen; keine eigene Spieluhr |
| Replay-Analyse und Training | Bolo-Pilot implementiert | [Analyse](../../dev/docs/replay-analysis.de-DE.src.md), [Training](../../dev/docs/bolo-learning.de-DE.src.md); keine universelle Trainingsplattform |
| Lokaler Dienst und Erweiterung | Beta implementiert | `src/native-agent.mjs`, `dev/pilots/bolo-native/`; [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md) |
| WebAssembly, WebGL/WebGPU | Option / nicht im aktuellen Modell | Kleine Netze laufen in JavaScript auf CPU; GPU nur nach konkreter Messung |
| Unity und Unreal | Gemeinsame Rasteraufgabe mit demselben Python-Bot | [Unity](../../dev/docs/unity.de-DE.src.md): 2022.3.13f1, Windows-Editor, Mono-Player, natives Windows-IL2CPP ab 0.32.0, Live-Modus ab 0.33.0 und lokales WebGL/IL2CPP in Edge über HTTP sowie ab 0.31.0 über HTTPS/WSS; ab 0.34.0 HTTPS-Seite auf LAN-Origin mit Loopback-WSS; ab 0.35.0 Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS. [Unreal](../../dev/docs/unreal.de-DE.src.md): C++ und Blueprint im Windows-Editor 5.8.4, kopflos, sichtbares Editor-Spiel, verpacktes Windows-Spiel, PIE mit zwei Fenstern und Live-Modus ab 0.33.0. Weitere Plattformen und Remote offen. |

## Datenflüsse und Zuständigkeit

REST / WebSocket / MCP → Operationsregister und Gate → gemeinsamer Dispatcher → Spieladapter → Engine. Ergebnisse und Beobachtungen werden nach dem jeweiligen Schema zurückgegeben. Python verwendet denselben REST-Vertrag. Transportwechsel erzeugt keine neue fachliche Operation oder Berechtigung. Zustandsübertragung ist profilgebunden, keine allgemeine laufende Replikation beliebiger Engineobjekte.

Browser-Spieladapter → BrowserAgent → Worker (Regelbot oder Modell) → validierte, zeitlich zugeordnete Aktion → Spieladapter. Die Engine besitzt den Takt. Veraltete Antworten nach Pause, Entzug, Abbruch oder Neustart verwerfen.

Optionaler nativer Weg: Spielseite → NativeWorker/Content Script → Chrome-Service-Worker → Native-Messaging-Host → Regelbot/Modell; Antwort zurück über denselben Weg. Explizite Tabfreigabe, festes Hostprotokoll, keine offenen Ports oder beliebigen Befehle. Wiederherstellung nach Reload erlaubt eine Verbindung, startet keinen Bot automatisch.

## Paket- und Enginegrenzen

Bolo und Oxyd nutzen lokal `aigcf: file:../../AIGCF` im jeweiligen Challenge-Paket. Kompatibilitätsfassaden erhalten alte Imports. Browsermodule entstehen reproduzierbar aus der installierten Version; Oxyds Serverpaket enthält einen portablen Snapshot mit Prüfsummen. Kein Submodul und keine handgepflegte Kernkopie. Details: [Integration](../../dev/docs/integration.de-DE.src.md).

`solo-clock`, `validation`, `protocol-version`, `gate` und `contract` sind ohne Node-/Browserimporte verwendbar. `core` und Netzwerkmodule sind die Node-Referenzimplementierung, keine vollständige Browser-/Unity-Laufzeit. Der Basisvertrag verlangt noch diskrete positive Ticks, Seed und PNG/Raster-Beobachtungen. Bolo-Pilotprofile besitzen eigene versionierte Merkmale; ihre Pixelmaße werden keine Kernpflicht.

## Determinismus und Training

Spielreplay, Datensatz und Modell getrennt versionieren. Eine mit der heutigen Engine wiederholbare alte Aufnahme beweist nicht Identität mit der damaligen Partie. Die Trainingspipeline nimmt deshalb synchrone Beobachtungs-/Aktionspaare auf und prüft sie mit dem nativen Replay. Forschungssicht und erlaubte Wettbewerbsbeobachtung bleiben getrennt.

Offline-Python-Training → validiertes Modell → JavaScript-CPU-Inferenz im Worker oder Dienst. Der ausgelieferte experimentelle Stand `counterfactual-classifier-001` verwendet Schema `bolo-counterfactual/3`, gelernte Auswahl aus festen Manövern und einen eingefrorenen Vorgänger. Modellherkunft: [Metadaten](../../dev/pilots/bolo-native/model-provenance.json). Kein Online-Lernen, keine laufenden Physik-Gegenproben im Browser und kein nachgewiesener allgemeiner Vorteil gegenüber dem Regelbot.

## Robustheit ab 0.18.0

Proxy-Verbindungsaufbau und Antwortwartezeiten sind getrennt begrenzt (je 30 Sekunden, konfigurierbar), ohne automatische Wiederholung gesendeter Aktionen. Challenge-Budgets stammen aus validierten Adapterfähigkeiten und gelten eingefroren für Dispatcher, Läufe, Echtzeit und Replayverifikation. Transportgrößen bleiben separat begrenzt. Adapter erhalten die Spec zusätzlich als isoliertes drittes open-Argument. Das unabhängige ausführbare Beispiel und die Testfixture teilen sich examples/rotation.mjs.

## Lokaler Prozesskanal, Entwicklungsstand 0.22.0

Node-spezifischer `src/process-agent.mjs`, gemeinsame Prozesshüllen in `src/process-contract.mjs`. Ein Prozess je Instanz, genau eine offene Anfrage, Session-/Episoden-/ID-Korrelation, begrenzte Frames, Timeout/EOF/Stop. Spielschema, Gate und Engine-Uhr bleiben unverändert bei ihren bisherigen Eigentümern. Echte Python-/Bolo-Abnahme auf Windows und am 18.12.2026 zusätzlich unter Ubuntu 24.04 in WSL2: 323 Ticks, 81 Entscheidungen, zwei verifizierte gleiche Läufe. [Vertrag und Grenzen](../../dev/docs/process-agent.de-DE.src.md). Keine Browserauthentifizierung, Remote-Freigabe oder neue Spielprofilversion implementiert. Eigene macOS-Abnahme bleibt offen.

## Gemeinsame Spielprofile und Browserkopplung, 0.23.0

`game-profile.mjs` ist laufzeitneutral und verwendet den vorhandenen Schemaprüfer: geschlossene begrenzte Datenprofile, Fähigkeiten, Seedoptionen und Aushandlung. `schemas/` wird aus Pflegequellen erzeugt. Neue Erweiterung aigcf-game/1 ausdrücklich getrennt von Challenge/Replay 0.2.0. Kein zweiter Engine-Takt oder Ersatz der bisherigen Sessionverwaltung. [Fachquelle](../../dev/docs/game-profiles.de-DE.src.md).

`browser-coupling.mjs` ist ein separater expliziter Loopback-Host. Nur lokale API erteilt Freigaben an exakte Origins/vorkonfigurierte Agenten/ausgehandelte Profile. Einmalige Tickets, monotone IDs/Ticks, Episodenwechsel und Widerruf binden den Datenweg. `browser-connection.mjs` läuft ohne Node im Browser und akzeptiert ab 0.35.1 Loopback-`ws:` und `wss:`. Bestehende REST-/WS-Origin-Sperren und Native Messaging unverändert. Raster-Python-Bot und sichtbares Browserbeispiel auf Windows und am 18.12.2026 mit headless Chromium unter Ubuntu 24.04 in WSL2 geprüft; Unity- und Unreal-Bindungen siehe unten. Lokales HTTPS/WSS für Unity-Web ab 0.31.0; ab 0.34.0 LAN-HTTPS-Seite zu Loopback-WSS. Remote und öffentliche Zertifikate bleiben offen. Eigene macOS-Abnahme bleibt offen. [Vertrag](../../dev/docs/browser-coupling.de-DE.src.md).

## Erste Unity-Bindung, 0.24.0

UPM-Paket unter unity/com.aigcf.integration; Runtime enthält native CouplingConnection und diskrete GridWorld/GridDemo. C# verwendet die existierende origin-/ticketgebundene Loopback-Kopplung; ProcessAgent startet weiterhin denselben Python-Bot. Keine neue Uhr/Prozesshülle und keine Änderung am alten 0.2.0-Vertrag. Gemeinsame Profil-/Konformitäts-JSON und Lizenzdateien werden bytegleich beim Build ins separate UPM-Paket kopiert. NUnit Edit-/Play-Mode-Abnahme auf Windows/2022.3.13f1; Grafischer Editor und Windows-x64-Mono-Player ab 0.25.0 geprüft; WebGL/IL2CPP unter lokalem HTTP in Edge ab 0.26.0 und unter lokalem HTTPS/WSS ab 0.31.0 geprüft; natives Windows-IL2CPP-Player ab 0.32.0 geprüft; andere Plattformen offen. [Pflegequelle](../../dev/docs/unity.de-DE.src.md).

WebGL 0.26.0 verwendet BrowserSocket/jslib unter denselben C#-Vertragsprüfungen. Kein nativer Socket im Browser, keine simulierte Origin. Der vorhandene Host bindet das Einmalticket an die tatsächliche Seiten-Origin und startet denselben Python-Bot. Zweimal acht Aktionen und unabhängige Replaydownloads; falsche/verbrauchte Tickets, fremde Origin und Widerruf geprüft. Quell-Fingerabdruck verhindert veraltete Buildabnahme. [Web-Fachquelle](../../dev/docs/unity-web.de-DE.src.md).

## Unreal ab 0.27.0

`unreal/AIGCF` trennt das Laufzeitmodul (Raster, GameInstance-Subsystem, Actor Component und Beispielactor) vom Editor-Commandlet (Blueprint, Map und Abnahme). Ab 0.28.0 stellt das Beispiel gerenderte Zellen dar und kann ein Windows-Spiel erzeugen. Ab 0.30.0 steuert `AIGCFPieAccept` zwei PIE-Fenster unter einem Prozess mit getrennten Tickets. WebSocket-Antworten gehen generationsgebunden an den Game Thread. Die Weltbereinigung leert nur die eigene Welt und ihr Journal. `dev/tools/grid-host.mjs` bedient Unity und Unreal; `dev/tools/unreal-replay.mjs` rekonstruiert die C++-Diagnosejournale in JavaScript. Keine zweite Python-Kopie oder neue Challenge-Protokollversion. [Fachquelle](../../dev/docs/unreal.de-DE.src.md).
