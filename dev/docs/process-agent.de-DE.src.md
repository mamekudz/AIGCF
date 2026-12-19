# Lokale Prozessschnittstelle für externe KIs

Stand 17.12.2026, Prozesskanal seit 0.22.0 (Pflegestand 0.23.0); lokal implementierter Teil von T0.4/T2.1/T2.3. Die separate Browserkopplung ist ab 0.23.0 verfügbar; keine fertigen Plattforminstaller oder Unity-/Unreal-Integration. Die bestehende Replay-/Vertragsversion 0.2.0 bleibt unverändert. Dieses Dokument ist die deutsche Pflegequelle; Übersetzungen stehen aus.

## Vertrag aigcf-process/1

Node-Einstieg `aigcf/process-agent`: `ProcessAgent`, `PROCESS_PROTOCOL`, maschinenlesbare `PROCESS_FRAMES` und `ValidateProcessFrame`. Die Frame-Schemas verwenden den bestehenden gemeinsamen Schemaprüfer; Spielaktionen behalten ihren eigenen Adaptervertrag. Eine Instanz besitzt einen ausdrücklich lokal konfigurierten Kindprozess. Konstruktor: absoluter `command`, feste `args`-Liste, optional absolutes `cwd`, `profile`, synchroner `validate(action)`-Prüfer. Keine Shellauswertung oder Programmauswahl über Webseiten. Der Prozess erbt die Umgebung und Rechte des Hosts: vertrauenswürdige lokale Programme, keine Betriebssystem-Sandbox. Kindeskinder/Prozessgruppen sind noch nicht verwaltet; freigegebene Bots müssen selbstständig ohne Hintergrundprozesse arbeiten.

UTF-8-JSON, eine Nachricht pro LF-Zeile. Maximal 65.536 Byte inklusive LF, lokal auf 256–1.048.576 Byte konfigurierbar (`maxBytes`). stdout ausschließlich Protokoll; stderr separat, nur die letzten 8192 Zeichen im Arbeitsspeicher. Keine Protokollierung geheimer Beobachtungen durch den Supervisor. Kein MCP und kein Chrome-Native-Messaging. Exakte gemeinsame Version und exaktes Spielprofil sind erforderlich; noch keine Aushandlung mehrerer Fähigkeiten oder Vektor-/seedloser Spielverträge.

| Richtung / Typ | Pflichtfelder neben type | Regel |
| --- | --- | --- |
| Host → hello | protocol, profile, session | Session ist neue zufällige UUID; profile ist ein spieldefinierter Bezeichner |
| Bot → ready | protocol, profile, session | Alle drei Werte unverändert zurückgeben; keine Zusatzfelder |
| Host → observe | id, session, episode, observation | Monotone Request-ID, explizite Episode; Beobachtung ist bereits durch den Host autorisiert |
| Bot → action | id, session, episode, action | Exakte Korrelation; keine Zusatzfelder; Aktion durch bestehenden Adapterprüfer validieren |

Beispiel Handshake (hier verkürzte Sessionkennung):

```json
{"type":"hello","protocol":"aigcf-process/1","profile":"bolo-tracking/1","session":"example"}
{"type":"ready","protocol":"aigcf-process/1","profile":"bolo-tracking/1","session":"example"}
```

`Start()` führt den Handshake aus. `Request(observation, {episode})` erlaubt genau eine offene Anfrage, keine Warteschlange und keine Wiederholung. Der Host führt die zurückgegebene Aktion über bestehende Gate-/Adapterwege aus. Tickzuordnung und Spielzeit bleiben beim Host; der Supervisor besitzt keine Engine-Uhr. Der jetzige Referenzlauf nutzt kontrollierten Schrittbetrieb. Ein Echtzeithost muss vor Anwendung zusätzlich seine Tickfrist und Berechtigung prüfen; `Request` allein ist kein Echtzeit-Aktionsplaner.

Timeout (`timeoutMs`, Standard 1000 ms, 1–120000 ms), EOF, Prozessabsturz, ungültiges JSON/UTF-8, Übergröße, falsche Version, Session oder Episode sowie ungültige Aktion stoppen die Steuerung. Keine automatische Wiederverbindung, keine doppelte Aktion. `Stop()` entzieht synchron die Antwortannahme, verwirft ausstehende Aktionen, schließt stdin und beendet nur diesen Kindprozess; nach `stopMs` (Standard 500 ms) folgt nötigenfalls SIGKILL. Auf Windows erfolgt die Prozessbeendigung nach dortiger Node-Semantik; kein garantiert kooperatives Shutdown-Protokoll. Kein automatischer Neustart; für eine neue Freigabe neue Instanz erstellen. Ein Reset darf keine noch offene Anfrage weiterverwenden: vorher stoppen oder Antwort abwarten, neue Episode zuordnen.

## Python-/Bolo-Referenzlauf

Voraussetzungen wie beim [Schnellstart](bolo-quickstart.en-US.md): Node ab 22, Python ab 3.10, vollständiger separater Bolo-Adapter und dessen Abhängigkeiten. `AIGCF_BOLO_ROOT` bezeichnet den absoluten ai-challenge-Ordner, `AIGCF_PYTHON` den absoluten Python-Interpreter. Alternativ beide Pfade ausdrücklich als Argumente:

```powershell
$env:AIGCF_PYTHON = python -c "import sys; print(sys.executable)"
$env:AIGCF_BOLO_ROOT = 'C:\Games\Bolo\ai-challenge'
npm run example:bolo-process
# Oder: npm run example:bolo-process -- --python <absoluter-Interpreter> --reference <absoluter-Adapterordner>
```

Der CLI-Einstieg startet zwei frische Prozesse/Sitzungen mit dem bestehenden Python-tracking-1-Bot (Wrapper `dev/pilots/bolo-reference/process-bot.py`). Keine neue Strategie: dieselbe bekannte öffentliche Übung, Seed 7. Hostseitig vorhandene Challenge/Gate/Adapter-Prüfungen; kein REST-Port erforderlich. Ergebnis und beide Originalreplays unter `.local/bolo-process/`, unabhängige Replayprüfung und Vergleich ohne Wandzeit. Abbruch mit Ctrl+C beendet Prozess und Sitzung. CLI-stdout enthält nur das Ergebnis, Fehler gehen nach stderr mit Exitcode 1.

Windows-x64-Abnahme am 17.12.2026: zweimal 323 Ticks / 81 Entscheidungen, Referenzfall gelöst, beide Replays gültig und vergleichbar. Dieselbe Prozessabnahme am 18.12.2026 unter Ubuntu 24.04.3 in WSL2 mit Node 22.19.0 und Python 3.12.3. Kein Blindtest und kein Training. macOS ARM64 ist weiterhin nicht abgenommen. Die Browserkopplung ist ein separater Vertrag.

## Abnahme und nächste Schnittstellenarbeit

`npm run test:process` und eingebunden in `npm run test:challenge`/`npm test`: fragmentierte Frames, zwei isolierte Prozesse, Version/Session/Episode, Framegröße, EOF/Absturz, Timeout, konkurrierende Anfrage, Stoppen und keine Wiederholung. Der echte Python-/Bolo-Lauf ist zusätzlich auszuführen; ein reiner Protokolltest ersetzt ihn nicht.

Spielprofilschemas, Vektoren/optionaler Seed, Fähigkeitsaushandlung sowie lokale Browserfreigabe mit Widerruf sind ab 0.23.0 umgesetzt. Wiederverbindung erfordert eine neue Freigabe. Offen bleiben allgemeine Teilnehmer-/Replaydienste, opt-in Remote-Grenze, macOS und das Linux-Installationspaket der T2.4-Matrix. Unity/Unreal müssen die vorhandenen Konformitätsfälle mit ihren echten Enginebindungen nachweisen. Bestehende Loopback-Prüfungen bleiben unverändert.

Fortschreibung 0.23.0: gemeinsame Spielprofile und lokale Browserkopplung inzwischen als separate Erweiterungen umgesetzt, siehe [Spielprofile](game-profiles.de-DE.src.md) und [Browserkopplung](browser-coupling.de-DE.src.md). Die obige Prozess-Teilabnahme und deren Plattformgrenzen bleiben erhalten; Remote/Enginepakete weiterhin offen.
