# Lokale Paketintegration

> Standhinweis 17.12.2026: Die Integrationsgrenzen gelten weiterhin. Die historische Beschreibung der ersten Browser-KI unten wurde später um Modellwahl und lokalen Native-Dienst ergänzt. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

Seit 0.8.0 verwenden die Challenge-Projekte von Bolo und OxydClassics AIGCF als lokale npm-Abhängigkeit. Es gibt kein Git-Submodul. Die Abhängigkeit steht jeweils in `ai-challenge/package.json` als `"aigcf": "file:../../AIGCF"`; die Lockdatei hält diese Zuordnung fest.

## Installation

Die drei Projekte müssen als benachbarte Ordner vorliegen. Zuerst in AIGCF `npm ci` ausführen, anschließend in jedem `ai-challenge`-Verzeichnis `npm ci`. npm verknüpft das Framework; Änderungen an AIGCF wirken daher unmittelbar auf beide lokalen Entwicklungsprojekte. Ein laufender Node-Prozess muss für geänderte Module neu gestartet werden. Diese lokale Verknüpfung ist kein eingefrorener Release: Für die Weitergabe einen geprüften Paketstand beziehungsweise ein Paketarchiv festlegen.

`package.json.files` begrenzt das installierbare Paket auf Laufzeitmodule und Python-SDK. npm ergänzt Paketmetadaten und README. Buildwerkzeuge, Logos, Pilotseiten, interne Dokumente und lokale Daten gehören nicht in dieses Paket. `npm pack --dry-run --json` und der Pakettest prüfen die Grenze. Das öffentliche Entwicklungsrepository und das installierbare Laufzeitpaket haben unterschiedliche Dateiumfänge.

## Gemeinsame Funktionen und Adapter

- Bolo importiert Challenge, Gate, Vertrag, Protokoll und Transporte aus `aigcf/*`. `reference.mjs` erhält die alten Importnamen als Kompatibilitätsfassade. Das Browser-Portal, PDF-Werkzeuge und Playwright-Testwerkzeuge stammen vorläufig weiterhin aus Oxyd; diese ausdrücklich benannten Werkzeugabhängigkeiten sind keine zweite Kernimplementierung.
- Oxyd verwendet dieselben Module. Seine alten Modulpfade bleiben als kleine Fassaden erhalten, damit bestehende CLI-Aufrufe, Tests und weitere lokale Verbraucher weiter funktionieren.
- AIGCF enthält zusätzlich `course-challenge`, `extended-contract`, `courses`, `rankings`, `leaderboard`, `heatmap` und `multiplayer`. Kurs- und Replay-Auswertung, Ranglistenfilterung, räumliche Heatmaps und der gemeinsame Mehrspielerablauf werden dadurch zentral gepflegt.
- Oxyd liefert weiterhin Spieladapter, räumliche Traces, Einmalaktionen, Kaffeepausen und die vorhandene Darstellung der Zeitnachweise. Endpunkte und Zugangsdatenbeschaffung für seinen Ranglistenserver bleiben ausschließlich im Oxyd-Host. AIGCF enthält keine dafür kopierten Serveradressen oder Tokenpfade.
- Operatorfenster, Spielgegner, Serverbetrieb, Teilnehmerverwaltung, Raum-/Turnierdienste und spielspezifische Lern- und Planungssysteme bleiben im jeweiligen Host. Ihre Verallgemeinerung ist nicht mit der Kernintegration gleichzusetzen. Die bestehenden Dienste verwenden über die Fassaden bereits die gemeinsamen Protokoll- und Transportbausteine.
- Die Python-Spielklassen verwenden das AIGCF-SDK aus der lokalen Paketinstallation. Oxyd ergänzt nur seine zusätzlichen Befehle; bestehende Standardadressen bleiben in den Spielklassen.

Die gemeinsamen Erweiterungspunkte `requestMode`, `createClock`, `verificationResult` und die Weitergabe optionaler Adapteroptionen ändern keine Berechtigung: Jeder öffentliche Aufruf bleibt im zentralen Gate und Dispatcher. `localView` erlaubt einem Host eine ausdrückliche lokale Leseansicht; die zugehörige Operation muss als lesend registriert sein. Ohne diese Option bleibt die REST-Originprüfung unverändert streng.

## Bolo auf GitHub Pages

Bolos Task `ai:build-browser` erzeugt aus der installierten AIGCF-Abhängigkeit ausschließlich den kleinen Worker-Controller und Validator sowie Bolo-eigene Steuerung, Worker und eingefrorene Tracking-Regeln. Die erzeugten statischen Module liegen in `bolo-1986/docs`. Hashbasierte Modulverweise sorgen für zusammenpassende Browser- und Worker-Versionen. Das ist ein reproduzierbarer Browser-Build, keine manuell gepflegte zweite Frameworkkopie.

Die Spielseite bietet „Let local AI play“, „Pause AI“ und „Take over manually“. Der Worker läuft vollständig im Browser; kein lokaler Node-Dienst, keine Cloud-Inferenz, kein Modelltraining. Er sieht nur Ballposition/-geschwindigkeit, Schlägerposition und den Entscheidungstick. KI-Nutzung markiert die gesamte Partie als unterstützt; auch nach manueller Übernahme wird kein menschlicher Highscore übermittelt. Fokusverlust, Menüwechsel und Abbruch beenden die Steuerung. Eine neue menschliche Partie beginnt ohne diese Markierung.

`publish:classic1986` beziehungsweise der bestehende Veröffentlichungsfunktionsname in Bolo baut die Browserdateien vor dem vorhandenen Commit-/Push-Ablauf neu. Die Einrichtung allein führt keinen Push aus. Für lokale Abnahme die echte statische GitHub-Pages-Ausgabe unter einem Repository-Unterpfad testen, einschließlich Worker-Laden, Pause, Übernahme und Ausschluss von Highscoreübermittlung. Der Test `ai-challenge/browser-ai.test.mjs` deckt dies ab.

## Prüfungen

In AIGCF: `npm test`; zusätzlich `AIGCF_REFERENCE_ROOT` und `AIGCF_BOLO_ROOT` auf die beiden Challenge-Verzeichnisse setzen und `npm run test:reference` ausführen. Die ursprünglichen Extraktionsprüfsummen bleiben in `dev/migration-source.json.files` erhalten; `integratedFiles` dokumentiert die bewusst umgestellten Spielmodule.

In Bolo: `npm test` im Challenge-Verzeichnis sowie die vorhandenen Classic-/Renew-Spieltests. In Oxyd: `npm test` sowohl im Challenge-Verzeichnis als auch im Projektstamm. Optionale Gymnasium-Prüfungen benötigen dessen gesonderte Installation. Bestehende dokumentierte Replay-Ausnahmen sind von neu auftretenden Abweichungen zu unterscheiden.

## Veröffentlichungsgrenze nach der lokalen Umstellung

Oxyds Serverpaket enthält ab dem Entwicklungsstand 1.19.6 einen portablen Snapshot der installierten AIGCF-Laufzeit einschließlich erforderlicher Laufzeitabhängigkeiten. Der Packschritt nutzt `npm pack --ignore-scripts`, prüft die AIGCF-Version gegen die Host-Lockdatei und vermerkt konkrete Versionen sowie SHA-256-Werte unter `server/deploy/aigcf-runtime.json`. Im Release liegen reguläre Paketdateien unter `node_modules/`; die lokale Entwicklung behält `file:../../AIGCF`. Eine Installation oder ein Nachbarprojekt auf dem Server ist nicht erforderlich.

`npx gulp deploy:test` im Oxyd-Projekt prüft den vollständigen und inkrementellen Export in einem temporären Verzeichnis ohne benachbarte Projekte. Dazu gehören alle AIGCF-Exporte, WebSocket-Auflösung, ein begrenzter Trainingslauf, Serverstart, HTTP/MCP/OAuth, Dateiprüfsummen und der Ausschluss von Paketdateien aus HTTP-Antworten. Der Task veröffentlicht nichts. Die lokale Prüfung ersetzt keinen späteren HTTPS-Test nach einem ausdrücklich beauftragten Deployment.

Oxyds `git:push` veröffentlicht dagegen das gebaute Browser-Spiel und freigegebene Dokumentation nach GitHub Pages; die Challenge-Laufzeit und Serverdienste gehören nicht zu diesem Export. Eine Pages-Veröffentlichung ersetzt daher keine Prüfung des Serverpakets. Operatorfenster und spielspezifische Lern- und Planungsfunktionen verbleiben weiterhin beim Host.
