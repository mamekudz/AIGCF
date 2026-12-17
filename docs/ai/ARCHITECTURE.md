# Architektur und Implementierungsstand

Basis: Paket/Dienst 0.21.0 (GitHub-Veröffentlichung am 17.12.2026), Chrome-Erweiterung 0.2.4, Replay-/Vertragskern 0.2.0. **Implementiert** bedeutet vorhandener Code; es ersetzt keinen aktuellen End-to-End-Test.

Verbindliche Weiterentwicklung seit 17.12.2026: [Integrationskonzept](INTEGRATION_CONCEPT.md) mit Codeabgleich, Protokollentwurf, Plattformmatrix und offiziellen Unity-/Unreal-Zielen; Umsetzung und Community-Abhängigkeiten in der [Roadmap](ROADMAP.md). Die nachstehende Tabelle beschreibt weiterhin den Ist-Stand.

## Komponenten

| Bereich | Status | Verantwortlichkeit und maßgebliche Quelle |
| --- | --- | --- |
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
| Unity und Unreal | Offizielle Integrationen geplant | Keine Engine-Pakete implementiert; gemeinsamer externer Referenzbot und Beispielaufgabe spezifiziert; nichtdeterministische/seedlose Profile und Remote-Autorisierung offen |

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
