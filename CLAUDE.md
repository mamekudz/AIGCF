# AIGCF – verbindliche Projektanleitung

## Zweck und Geltung

AIGCF steht laut Beschreibung des GitHub-Repositorys `mamekudz/AIGCF` für **AI Game Challenge Framework**: ein engineunabhängiges Framework zur Entwicklung, Prüfung und Bewertung von KI-Agenten in Spielen, mit standardisierten APIs, reproduzierbaren Experimenten, Replay-Analyse und Wettbewerben. Herkunft: Repository-Beschreibung, geprüft am 16.12.2026. Das Repository war leer; der initiale Entwicklungsstand ist 0.1.0.

Der Benutzer hat am 16.12.2026 die Übernahme und Verallgemeinerung der AI-Challenge-Funktionen aus `C:\Projects\OxydClassics\ai-challenge` als Projektziel festgelegt. AIGCF soll diese Funktionen anderen Spielen und Clients über eine gemeinsame Grundlage bereitstellen. Die Referenz umfasst insbesondere Sitzungen und Berechtigungen, Adaptervertrag und Operationsregister, REST/WebSocket/MCP, Python-Anbindung, Replays und Vergleichsläufe, Auswertung sowie Mehrspielerfunktionen. Vor der Migration `ARCHITECTURE.md`, `ROADMAP.md`, die jeweilige Fachdokumentation, Implementierung und Tests im Referenzprojekt abgleichen. Dortige historische Aussagen gegen den aktuellen Code prüfen.

AIGCF befindet sich in Entwicklung. Hier sind bislang Projektwerkzeuge und Dokumentationsgrundlagen implementiert; die fachlichen Laufzeitfunktionen sind noch nicht migriert. Referenzfunktionen nicht als bereits in AIGCF verfügbar darstellen. Keine neuen Protokolle oder Produktanforderungen erfinden. Spielphysik, Renderer, Assets und spielspezifische Strategien bleiben in Adaptern oder den Spielprojekten. Gemeinsame Schnittstellen kompatibel übernehmen und mit einem unabhängigen Adapter prüfen. Private Unterlagen, Schlüssel, Teilnehmerdaten, Lösungsbestände und vertrauliche Aufgaben nicht übernehmen. microCSS oder µJS2CS erst einsetzen, wenn ein konkreter Projektteil dies benötigt.

## Syntax und Benennung

- JavaScript und Build-Module als ESM mit `import` und `export` schreiben.
- Bezeichner, Kommentare, JSDoc und Build-Konfiguration in amerikanischem Englisch verfassen. Vier Leerzeichen, Semikolon und öffnende Blockklammer auf der Deklarationszeile.
- Klassen und öffentliche Funktionen: `PascalCase`; interne Hilfsfunktionen: `_PascalCase`; Parameter einschließlich Callback-Parameter: `_lowerCamelCase`; lokale Variablen: `lowerCamelCase`; benannte Konstanten: `UPPER_SNAKE_CASE`.
- Im JSDoc tatsächliche Parameternamen verwenden. Externe APIs, Protokollfelder und kompatible bestehende Schnittstellen nicht wegen dieser Konvention umbenennen.
- `.editorconfig` und `.gitattributes` einhalten: UTF-8 ohne BOM, LF, abschließender Zeilenumbruch. Binärdateien nicht als Text behandeln.
- Größen mit Byte, KB, MB, GB und TB bezeichnen; jede Stufe entspricht 1024 Einheiten. Raten entsprechend KB/s und MB/s.

## i18x: englische Programmtexte

- `en-US` ist Quell- und Rückfallsprache für alle übersetzbaren Programmtexte, einschließlich Task-Gruppen, Anzeigenamen, Beschreibungen, Meldungen und Release-Notizen.
- Vollständige Phrasen als extrahierbare Literale mit stabilen Platzhaltern und Kontext schreiben. Keine zusammengesetzten Satzfragmente. Werte separat übergeben.
- `InstallStringExtensions()` aus `gulp-mu-gulp-api` initialisiert die geprüfte API. `.i18xRegister()` markiert Literale für spätere Anzeige; `.i18xTrans(values)` übersetzt bei Ausgabe. Keine eigene Übersetzungsengine bauen.
- Kataloge: `i18x/gulp/<locale>.json`. Zielsprachen: `de-DE`, `en-US`, `es-ES`, `fr-FR`, `ja-JP`, `ko-KR`, `ru-RU`, `zh-CN`.
- `i18x:check` nutzt wie microGulp ausschließlich dessen vorhandene Parserkopie aus `dev/vendor/i18xe-sync/i18x.js`, ohne das vollständige npm-Paket und dessen alte HTTP-Abhängigkeiten. Die Dateien stammen unverändert aus `microGulp/src/vendor/i18xe-sync/`; Herkunft und SHA-256 stehen in `dev/vendor/provenance.json`. Fremdcode samt Lizenzhinweisen und Formatierung erhalten. Der Parser läuft in einem separaten Prozess, damit dessen String-Erweiterungen die µGulp-Laufzeit nicht ersetzen. `i18x:extract` erzeugt nur einen lokalen Übersetzungsbericht. Keine Netzwerk-Synchronisation ohne projektspezifische Konfiguration.
- Während der Entwicklung Pflegequellen bearbeiten. Übersetzungen nur bei Übersetzungsauftrag oder vorgesehenem Veröffentlichungsschritt aktualisieren. Änderungen gezielt aus Quelle und letztem Übersetzungsstand ableiten. Fehlende Einträge ausdrücklich melden, niemals englische Kopien als erfolgte Fremdsprachenübersetzung ausgeben.

## Deutsche Dokumentationspflege

Programmtexte mit englischer Quellsprache sind von der deutsch gepflegten Dokumentation zu unterscheiden.

- README-Quelle: `dev/docs/readme/de-DE.src.md`. `de-DE.md` hält den zuletzt vollständig in die vorhandenen Zielversionen übertragenen deutschen Stand. `en-US.md` und weitere Sprachfassungen liegen daneben. Initial sind Deutsch und Englisch vorhanden; weitere Zielsprachen sind offen.
- `docs:build` setzt `README.md` reproduzierbar zusammen: Englisch, Deutsch, dann weitere vorhandene Sprachen in der festgelegten Reihenfolge. Sprachfassungen enthalten projektwurzelrelative Links, damit diese auch in der zusammengesetzten README stimmen.
- Eigenständige Markdown-Dokumente: `dev/docs/<Thema>.de-DE.src.md`, Vergleichsbasis `<Thema>.de-DE.md`, Übersetzungen `<Thema>.<locale>.md`.
- Word-Handbücher: `dev/docs/handbook/de-DE.src.docx` als Pflegequelle, `de-DE.docx` als Vergleichsbasis, z. B. `en-US.docx` als Übersetzung. Keine leeren oder unechten DOCX-Dateien erstellen. Erst ein Handbuch mit sinnvollem Inhalt anlegen.
- Die deutsche Handbuchgrundlage ist vorhanden und direkt in Word zu pflegen. Sie beschreibt Zweck, Übernahmeumfang, Architekturgrenzen, Einstieg und Migrationsprüfung. Noch keine Übersetzung erfolgt: `de-DE.docx` und weitere Word-Sprachfassungen erst nach tatsächlicher Übersetzung anlegen. Lokale Erstellungs- und Prüfhilfen sind keine zweite Inhaltsquelle.
- Markdown- und PDF-Ausgaben eines Word-Handbuchs ausschließlich aus der jeweiligen Word-Sprachfassung erzeugen. Der Dokumenttask nutzt bei vorhandenen Word-Sprachfassungen Pandoc für Markdown und LibreOffice für PDF. Beide Werkzeuge dann installieren und in PATH verfügbar machen. Keine zweite Inhaltsquelle pflegen.
- Vor Übersetzung `docs:diff` ausführen. Markdown wird als Diff gezeigt, Word inhaltlich über Pandoc verglichen. Layoutänderungen allein lösen keine vollständige Neuübersetzung aus. Erst nach erfolgreicher Übernahme in die beauftragten Zielsprachen die deutsche Vergleichsbasis aktualisieren. Der Build ändert Vergleichsstände niemals.
- Beispiele, Befehle und lokale Links gegen die Implementierung prüfen. `CLAUDE.md` direkt pflegen.

## Versionierung

- Einzige zentrale Pflegequelle: `RELEASES.json` im Projektstamm, exakt diese Schreibweise. Oberste Ebene Array, neueste Version an Index 0. `main`, `minor`, `revision` sind nichtnegative Ganzzahlen; `info` ist ein nichtleeres Array vollständiger en-US-Phrasen mit `<context="release note"/>`.
- Neue Funktionen erhöhen `minor`, reine Korrekturen `revision`; wesentliche inkompatible Änderungen begründen eine neue Hauptversion. Bei wesentlichen Änderungen Version und Release-Notizen im selben Arbeitsschritt aktualisieren.
- `date` (`YYYY-MM-DD`) erst bei tatsächlicher Veröffentlichung setzen. `commit` oder `commits` nur mit echten, im Repository auflösbaren Git-Bezügen ergänzen.
- `package.json` und Lockdatei müssen der aktuellen Version entsprechen; `check` prüft dies. `releases` zeigt die Historie mit µGulp `LogAccordion`.

## Werkzeuge und Arbeitsweise

- `npm ci`, `npm run build`, `npm test` und `npm run tasks` sind die lokale Abnahme. Node.js ab 22 und Git erforderlich. Die Lockdatei verwenden; keine persönlichen Dateipfade als npm-Abhängigkeiten.
- Quellen liegen in `dev/tools/`, `dev/tests/`, `dev/docs/` und `i18x/`. `README.md`, `dist/` und lokale Berichte sind erzeugt. `.local/` enthält ausschließlich lokale Laufzeitdaten, Sperren und private Konfiguration.
- Das Gulpfile darf beim Import keine Tasks, Server, Schreiboperationen oder Veröffentlichungen starten. Alle Tasks erhalten stabile technische Namen und eine passende Gruppe. `µGroups = { collapsed: "all" }`, Projekttitel `AIGCF`.
- Nur das Gulpfile im Stamm als Arbeitsprojekt laden: `microgulp.config.json` setzt `gulpfile`, `.vscode/settings.json` begrenzt eine gegebenenfalls global aktivierte Suche auf `^gulpfile\.mjs$`. Exportkopien in `dist/public` und Testkopien in `temp` dürfen keine weiteren Taskbäume erzeugen.
- Logo-Pflegequellen: `assets/logo.svg`, `logo-black.svg` und `logo-white.svg`. Geometrie in allen drei Fassungen gleich halten; transparente Hintergründe, keine Farbverläufe, maximal zwei Vollfarben. Das Signet kombiniert ein A, einen offenen Rahmen und ein quadratisches Agentensymbol. Die µGulp-Projektidentität und die README verwenden die Farbfassung.
- Schreibende Tasks verwenden zusätzlich zur µGulp-Metadatensteuerung eine prozessübergreifende lokale Sperre. Nie Sperren eines laufenden Prozesses löschen; nach Absturz verwaiste Sperre prüfen und manuell entfernen.
- Der Vorschau-Server zeigt nur erzeugte Dokumentation auf Loopback. `stop` beendet ausschließlich diese Instanz über ein zufälliges Kontrolltoken; keine pauschalen Node-Prozessabbrüche.
- Änderungen vollständig umsetzen und angemessen prüfen. Keine Platzhalter als fertig melden. Bestehende Benutzeränderungen erhalten. Keine Commits, Pushes oder Live-Deployments allein aufgrund eines Builds.

## Sicherung und Veröffentlichung

- `backup:nas` benötigt `MU_NAS_BACKUP` als absoluten, eigenen Zielordner. Robocopy `/E /XJ`, niemals `/MIR` oder `/PURGE`. Quelle und Ziel dürfen nicht ineinander liegen. `node_modules`, `.microgulp`, `.local`, `dist`, `temp` und `coverage` ausnehmen; zusätzliche Zieldateien erhalten.
- `dev/public-files.json` ist die explizite öffentliche Dateifreigabe. Neue Dateien vor Aufnahme prüfen. Keine privaten Serverkonfigurationen, Zugangsdaten, Freigabelinks, Backups oder Laufzeitdaten aufnehmen. Keine solchen Daten aus Referenzprojekten kopieren.
- `export` baut und prüft das Veröffentlichungspaket unter `dist/public/` samt SHA-256-Manifest. `git:prepare` prüft ohne Indexänderung; `git:publish` ist der ausdrückliche Commit-/Push-Task ausschließlich für `mamekudz/AIGCF`, Branch `main`. Root, Fetch-/Push-Remote, Index und freigegebene Dateien werden vor Commit und Push geprüft. Unbekannte vorgemerkte oder bereits getrackte Dateien führen zum Abbruch. Kein Force-Push.
- Serververöffentlichung: `server:prepare` erstellt ein geprüftes Archiv; `server:status` liest den aktuellen Symlink; `server:publish` überträgt ein neues unveränderliches Release und schaltet `current` atomar um; `server:rollback` stellt den vorherigen Stand wieder her. Linux-Ziel mit SSH/SCP, `bash`, `tar`, `flock`, `sha256sum` und GNU `mv` erforderlich. Alte Releases bleiben für Rollback erhalten.
- Private Konfiguration ausschließlich `.local/server.json`: `host` (SSH-Hostalias), `root` (dedizierter absoluter Linux-Pfad), `healthUrl` (HTTPS-Adresse, die `current/manifest.json` ausliefert). SSH-Schlüssel im SSH-Agent/SSH-Konfiguration verwalten, nicht im Projekt. Die Webserverzuordnung zu `current` muss vorhanden sein; sie wird nicht erfunden oder automatisch eingerichtet. Statusabfragen und Veröffentlichung verbinden sich nur bei ausdrücklichem Taskaufruf.
- Ein initiales Paket enthält Projektwerkzeuge und Dokumentation, noch keinen Framework-Dienst. Ein vorhandener serverseitiger Laufzeitdienst wird nicht installiert oder neu gestartet. Fehlende Voraussetzungen konkret melden.
- Den Server-Release-Ablauf ohne Netzwerk unter Linux mit `bash dev/tests/server-release.test.sh` prüfen; unter Windows beispielsweise `wsl -d Ubuntu -- bash /mnt/c/Projects/AIGCF/dev/tests/server-release.test.sh`. Der Test verwendet ausschließlich einen eigenen temporären Ordner und prüft Aktivierung, parallele Reservierung, Archivprüfsummen, Rückschaltung und Rollback. Er ersetzt keine spätere HTTPS-Prüfung am tatsächlich konfigurierten Ziel.
- Dieser Einrichtungsauftrag autorisiert lokale Prüfungen, keinen Git-Push und kein Live-Deployment.
