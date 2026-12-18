# AIGCF – verbindliche Anweisungen für KI-Agenten

## Einstieg und kontinuierliche Pflege

Das Projektgedächtnis gehört dem Entwickler und dem Projekt – nicht dem KI-Anbieter.
Diese Datei ist die zentrale Regelquelle für alle Entwicklungswerkzeuge. Sie übernimmt die bisherigen Regeln aus CLAUDE.md; anbieterspezifische Dateien verweisen hierher.

1. **Vor jeder Aufgabe:** Diese Regeln, [Wissensübersicht](docs/ai/README.md) und [Übergabe](docs/ai/HANDOVER.md) lesen. Danach nur fachlich relevante Wissensdateien und Pflegequellen konsultieren. Branch, `git status --short`, Diff und einschlägige Historie prüfen. Bestehende Entscheidungen berücksichtigen; verworfene Ansätze nur mit neuer Begründung aufgreifen.
2. **Während der Aufgabe:** Neue belastbare Erkenntnisse, Fehlerursachen und wesentliche Entscheidungen mit Quelle, Datum und Status erfassen. Beobachtung, Vermutung, Plan und Implementierung unterscheiden. Abweichungen ausdrücklich begründen. Keine privaten Gedankengänge oder internen Modellanalysen speichern: dokumentiert werden überprüfbare Ergebnisse und sachliche Entscheidungsgründe.
3. **Definition of Done:** Betroffene Wissensdateien aktualisieren, HANDOVER.md ersetzen statt endlos fortschreiben, gegebenenfalls ROADMAP.md und KNOWN_ISSUES.md korrigieren. Tatsächlich ausgeführte Prüfungen einschließlich Auslassungen und Voraussetzungen festhalten. Änderungen an Regeln, Fachquellen und Verweisen auf Widersprüche prüfen. Ohne diese Pflege ist die Aufgabe nicht abgeschlossen.

`docs/ai/` ist ein direkt auf Deutsch gepflegtes operatives Projektgedächtnis, keine generierte Ausgabe und keine zweite API-Dokumentation. Wie AGENTS.md wird es ohne Übersetzungsvergleichsbasis gepflegt. Die bestehenden Übersetzungsabläufe gelten weiterhin für Produktdokumentation unter `dev/docs/`. CLAUDE.md und GEMINI.md enthalten nur Werkzeugspezifika und Verweise.

## Git, Autorisierung und Vertraulichkeit

- Bestehenden Verlauf und Benutzeränderungen erhalten; keine ungefragten Resets, Bereinigungen oder History-Umschreibungen. Neue Arbeitsbranches standardmäßig `codex/<thema>`; keinen bestehenden Aufgabenbranch unnötig wechseln. Der Veröffentlichungstask verlangt weiterhin `main`; Änderungen zuvor regulär integrieren, Prüfungen nicht umgehen.
- Lokale Umsetzung autorisiert keinen Commit, Push, Store-Upload oder Live-Deploy. Bestehende ausdrückliche Autorisierung im jeweiligen Auftrag berücksichtigen; eine historische Freigabe nicht als Dauerauftrag behandeln. Veröffentlichung ausschließlich über vorhandene passende Gulptasks.
- Öffentliches Wissen nur in AGENTS.md und docs/ai/ aufnehmen. Vertrauliche Konzepte, Geschäfts-/Finanzierungsplanung, Partnervereinbarungen, unveröffentlichte Spieldetails und persönliche Kommunikation ausschließlich unter `dev/docs/internal/` pflegen. Zugangsdaten gehören auch dort nicht hinein.
- Private Quellen nicht vollständig in öffentliche Zusammenfassungen kopieren. Ein neutraler Hinweis auf fehlenden privaten Kontext reicht. Zum Wiederherstellen berechtigten Zugriff auf das separate private Repository verwenden; dessen Einladung allein beweist keine angenommene Mitgliedschaft.
- Öffentliche Freigabeliste und npm-Paketgrenze getrennt prüfen. Gitignore ersetzt keine Kontrolle bereits getrackter Dateien. Keine Chatkopien, lokalen Profile, E-Mail-Adressen oder privaten Zieladressen in das Projektgedächtnis übernehmen.

## Übernommene Projektregeln

## Zweck und Geltung

AIGCF steht laut Beschreibung des GitHub-Repositorys `mamekudz/AIGCF` für **AI Game Challenge Framework**: ein engineunabhängiges Framework zur Entwicklung, Prüfung und Bewertung von KI-Agenten in Spielen, mit standardisierten APIs, reproduzierbaren Experimenten, Replay-Analyse und Wettbewerben. Herkunft: Repository-Beschreibung, geprüft am 16.12.2026. Das Repository war leer; der initiale Entwicklungsstand ist 0.1.0.

Der Benutzer hat am 16.12.2026 die Übernahme und Verallgemeinerung der AI-Challenge-Funktionen aus `C:\Projects\OxydClassics\ai-challenge` als Projektziel festgelegt. AIGCF soll diese Funktionen anderen Spielen und Clients über eine gemeinsame Grundlage bereitstellen. Die Referenz umfasst insbesondere Sitzungen und Berechtigungen, Adaptervertrag und Operationsregister, REST/WebSocket/MCP, Python-Anbindung, Replays und Vergleichsläufe, Auswertung sowie Mehrspielerfunktionen. Vor der Migration `docs/ai/ARCHITECTURE.md`, `docs/ai/ROADMAP.md`, die jeweilige Fachdokumentation, Implementierung und Tests im Referenzprojekt abgleichen. Dortige historische Aussagen gegen den aktuellen Code prüfen.

AIGCF befindet sich in Entwicklung. Seit 0.3.0 enthält `src/` den schrittbasierten Einzelspieler-Kern: Sitzungen, Berechtigungen, Operationsregister und Schemas, Replays, isolierte Vorhersagen und lokale Übungsberichte. Umfang, Adaptervertrag und ausführbare Beispiele stehen in `dev/docs/migration.de-DE.src.md`. Seit 0.4.0 sind außerdem lokale REST-/WebSocket-Transporte, MCP über stdio und die gemeinsame Proxy-Brücke verfügbar; deren Vertrag und Lebenszyklus stehen in `dev/docs/transports.de-DE.src.md`. Seit 0.5.0 ist auch der gemeinsame Python-REST-Client verfügbar; Nutzung und Pflege stehen in `dev/docs/python.de-DE.src.md`. Seit 0.6.0 sind die gemeinsame Echtzeituhr und Zeitmessung verfügbar; Vertrag und Grenzen stehen in `dev/docs/timing.de-DE.src.md`. Seit 0.8.0 sind auch Ranglisten, Heatmaps und Mehrspielerbausteine übernommen; Bolo und Oxyd nutzen die Paketabhängigkeit mit kompatiblen Fassaden. Keine neuen Protokolle oder Produktanforderungen erfinden. Spielphysik, Renderer, Assets und spielspezifische Strategien bleiben in Adaptern oder den Spielprojekten. Gemeinsame Schnittstellen kompatibel übernehmen und mit einem unabhängigen Adapter prüfen. Private Unterlagen, Schlüssel, Teilnehmerdaten, Lösungsbestände und vertrauliche Aufgaben nicht übernehmen. microCSS oder µJS2CS erst einsetzen, wenn ein konkreter Projektteil dies benötigt.

`src/protocol.mjs` hält die Replay-Kompatibilitätsversion ausdrücklich getrennt von der Paketversion. Sie darf nicht bei jedem Paketrelease angehoben werden. Die übernommenen öffentlichen Methodennamen und niedrig geschriebenen Modul-Exporte bleiben als kompatible Schnittstellen erhalten; `src/index.mjs` bietet die projektüblichen benannten Exporte. Protokollcodes und Vertragsfelder nicht übersetzen. Neue Laufzeitfunktionen müssen durch `npm run test:challenge` abgedeckt sein; `npm run test:transport` prüft die lokalen Netzwerk- und MCP-Schnittstellen; `npm run test:python` prüft den Python-Client gegen die gemeinsamen Schnittstellen; `npm test` führt alle Testsuiten mit aus. Für Python-Tests Python ab 3.10 bereitstellen, gegebenenfalls mit `AIGCF_PYTHON` als Interpreterpfad. Transporte bleiben explizit gestartete Bibliotheksfunktionen, ausschließlich auf Loopback. MCP-stdout darf keine Status- oder Diagnoseausgaben enthalten. Der Proxy darf abgebrochene Spieloperationen nicht automatisch wiederholen. `npm run test:reference` benötigt `AIGCF_REFERENCE_ROOT`, optional `AIGCF_BOLO_ROOT`, und darf keine Quelldateien der Spielprojekte ändern. Die Herkunft des Extraktionsstands steht in `dev/migration-source.json`.

## Syntax und Benennung

- JavaScript und Build-Module als ESM mit `import` und `export` schreiben.
- Bezeichner, Kommentare, JSDoc und Build-Konfiguration in amerikanischem Englisch verfassen. Vier Leerzeichen, Semikolon und öffnende Blockklammer auf der Deklarationszeile.
- Klassen und öffentliche Funktionen: `PascalCase`; interne Hilfsfunktionen: `_PascalCase`; Parameter einschließlich Callback-Parameter: `_lowerCamelCase`; lokale Variablen: `lowerCamelCase`; benannte Konstanten: `UPPER_SNAKE_CASE`.
- Im JSDoc tatsächliche Parameternamen verwenden. Externe APIs, Protokollfelder und kompatible bestehende Schnittstellen nicht wegen dieser Konvention umbenennen.
- `.editorconfig` und `.gitattributes` einhalten: UTF-8 ohne BOM, LF, abschließender Zeilenumbruch. Binärdateien nicht als Text behandeln.
- Größen mit Byte, KB, MB, GB und TB bezeichnen; jede Stufe entspricht 1024 Einheiten. Ausdrücklich nicht KiB, MiB oder GiB verwenden. Raten entsprechend KB/s und MB/s.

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
- Beispiele, Befehle und lokale Links gegen die Implementierung prüfen. `AGENTS.md` und das operative Projektgedächtnis direkt pflegen; Anbieterdateien bleiben schlanke Verweise.

## Versionierung

- Zentrale Pflegequelle für das Framework und den lokalen Dienst: `RELEASES.json` im Projektstamm, exakt diese Schreibweise. Oberste Ebene Array, neueste Version an Index 0. `main`, `minor`, `revision` sind nichtnegative Ganzzahlen; `info` ist ein nichtleeres Array vollständiger en-US-Phrasen mit `<context="release note"/>`.
- Neue Funktionen erhöhen `minor`, reine Korrekturen `revision`; wesentliche inkompatible Änderungen begründen eine neue Hauptversion. Bei wesentlichen Änderungen Version und Release-Notizen im selben Arbeitsschritt aktualisieren.
- Jeder Eintrag in `RELEASES.json` braucht `date` (`YYYY-MM-DD HH:mm`, Ortszeit Europe/Berlin). „In Entwicklung“ ist kein Release-Status. Fehlt ein eigener Zeitpunkt, gilt die Zeit des vorherigen Eintrags plus eine Minute. `commit` oder `commits` nur mit echten, im Repository auflösbaren Git-Bezügen ergänzen.
- Die historischen Zeitangaben bis 0.14.1 wurden aus dem jeweils ersten Git-Commit mit dem betreffenden Release-Eintrag rekonstruiert. Gemeinsam eingecheckte Zwischenstände teilen sich dessen Zeitpunkt; dies belegt keine getrennten Veröffentlichungen.
- `package.json` und Lockdatei müssen der aktuellen Version entsprechen; `check` prüft dies. `releases` zeigt die Historie mit µGulp `LogAccordion`.

## Werkzeuge und Arbeitsweise

- `npm ci`, `npm run build`, `npm test` und `npm run tasks` sind die lokale Abnahme. Node.js ab 22 und Git erforderlich. Die Lockdatei verwenden; keine persönlichen Dateipfade als npm-Abhängigkeiten.
- Laufzeitquellen liegen in `src/` und `python/`; Werkzeuge, Tests und Dokumentation in `dev/tools/`, `dev/tests/`, `dev/docs/` und `i18x/`. `README.md`, `dist/` und lokale Berichte sind erzeugt. `.local/` enthält ausschließlich lokale Arbeitsdaten, Laufzeitdaten, Sperren und private Konfiguration.
- Das Gulpfile darf beim Import keine Tasks, Server, Schreiboperationen oder Veröffentlichungen starten. Alle Tasks erhalten stabile technische Namen und eine passende Gruppe. `µGroups = { collapsed: "all" }`, Projekttitel `AIGCF`.
- Nur das Gulpfile im Stamm als Arbeitsprojekt laden: `microgulp.config.json` setzt `gulpfilePattern` auf `^gulpfile\.mjs$`, `.vscode/settings.json` begrenzt eine gegebenenfalls global aktivierte Suche auf `^gulpfile\.mjs$`. Exportkopien in `dist/public` und Testkopien in `temp` dürfen keine weiteren Taskbäume erzeugen.
- Logo-Pflegequellen: `assets/logo.svg`, `logo-black.svg` und `logo-white.svg`. Geometrie in allen drei Fassungen gleich halten; transparente Hintergründe, keine Farbverläufe, maximal zwei Vollfarben. Das Signet kombiniert ein A, einen offenen Rahmen und ein quadratisches Agentensymbol. Die µGulp-Projektidentität verwendet für dunkle Hintergründe `assets/logo-white.svg`; die README verwendet die Farbfassung.
- Schreibende Tasks verwenden zusätzlich zur µGulp-Metadatensteuerung eine prozessübergreifende lokale Sperre. Nie Sperren eines laufenden Prozesses löschen; nach Absturz verwaiste Sperre prüfen und manuell entfernen.
- Der Vorschau-Server zeigt nur erzeugte Dokumentation auf Loopback. `stop` beendet ausschließlich diese Instanz über ein zufälliges Kontrolltoken; keine pauschalen Node-Prozessabbrüche.
- Änderungen vollständig umsetzen und angemessen prüfen. Keine Platzhalter als fertig melden. Bestehende Benutzeränderungen erhalten. Keine Commits, Pushes oder Live-Deployments allein aufgrund eines Builds.

## Sicherung und Veröffentlichung

- `backup:nas` benötigt einen absoluten, eigenen Zielordner: `MU_NAS_BACKUP` überschreibt `target` aus der nicht öffentlichen `.local/backup.json`. `backup:check` prüft mit Robocopy `/L` ohne Kopieren oder Löschen. Robocopy `/E /XJ`, niemals `/MIR` oder `/PURGE`. Quelle und Ziel dürfen nicht ineinander liegen. `node_modules`, `.microgulp`, `.local/backup-verification`, `dist`, `temp` und `coverage` ausnehmen; zusätzliche Zieldateien erhalten. `.local` einschließlich Trainingsdaten, Modellen und privaten Konfigurationen in die private NAS-Ordnerkopie aufnehmen. Die NAS-Kopie niemals als öffentlichen Export verwenden. Wiederherstellungstests ausschließlich unter `.local/backup-verification` ablegen. Prozesssperren, PID-Dateien und Browser-Testprofile nach Wiederherstellung nicht als laufende Dienste übernehmen; native Dienste mit dem vorhandenen Installer neu registrieren.
- `dev/public-files.json` ist die explizite öffentliche Dateifreigabe. Neue Dateien vor Aufnahme prüfen. Keine privaten Serverkonfigurationen, Zugangsdaten, Freigabelinks, Backups oder Laufzeitdaten aufnehmen. Keine solchen Daten aus Referenzprojekten kopieren.
- `export` baut und prüft das Veröffentlichungspaket unter `dist/public/` samt SHA-256-Manifest. `git:prepare` prüft ohne Indexänderung; `git:publish` ist der ausdrückliche Commit-/Push-Task ausschließlich für `mamekudz/AIGCF`, Branch `main`. Root, Fetch-/Push-Remote, Index und freigegebene Dateien werden vor Commit und Push geprüft. Unbekannte vorgemerkte oder bereits getrackte Dateien führen zum Abbruch. Kein Force-Push.
- Serververöffentlichung: `server:prepare` erstellt ein geprüftes Archiv; `server:status` liest den aktuellen Symlink; `server:publish` überträgt ein neues unveränderliches Release und schaltet `current` atomar um; `server:rollback` stellt den vorherigen Stand wieder her. Linux-Ziel mit SSH/SCP, `bash`, `tar`, `flock`, `sha256sum` und GNU `mv` erforderlich. Alte Releases bleiben für Rollback erhalten.
- Private Konfiguration ausschließlich `.local/server.json`: `host` (SSH-Hostalias), `root` (dedizierter absoluter Linux-Pfad), `healthUrl` (HTTPS-Adresse, die `current/manifest.json` ausliefert). SSH-Schlüssel im SSH-Agent/SSH-Konfiguration verwalten, nicht im Projekt. Die Webserverzuordnung zu `current` muss vorhanden sein; sie wird nicht erfunden oder automatisch eingerichtet. Statusabfragen und Veröffentlichung verbinden sich nur bei ausdrücklichem Taskaufruf.
- Ein initiales Paket enthält Projektwerkzeuge und Dokumentation, noch keinen Framework-Dienst. Ein vorhandener serverseitiger Laufzeitdienst wird nicht installiert oder neu gestartet. Fehlende Voraussetzungen konkret melden.
- Den Server-Release-Ablauf ohne Netzwerk unter Linux mit `bash dev/tests/server-release.test.sh` prüfen; unter Windows beispielsweise `wsl -d Ubuntu -- bash /mnt/c/Projects/AIGCF/dev/tests/server-release.test.sh`. Der Test verwendet ausschließlich einen eigenen temporären Ordner und prüft Aktivierung, parallele Reservierung, Archivprüfsummen, Rückschaltung und Rollback. Er ersetzt keine spätere HTTPS-Prüfung am tatsächlich konfigurierten Ziel.
- Dieser Einrichtungsauftrag autorisiert lokale Prüfungen, keinen Git-Push und kein Live-Deployment.

## Python-Anbindung

- Die kompatiblen Python-Methoden und Schlüsselwortparameter der Referenz einschließlich der Python-Protokollmethoden unverändert benennen. Neue gemeinsame Funktionen entsprechend den Projektkonventionen schreiben. Python-Syntax verwenden; keine JavaScript-Semikolons übertragen.
- `python/aigcf/commands.py` und `_version.py` ausschließlich durch `dev/tools/python.mjs` erzeugen. Das Operationsregister und `RELEASES.json` bleiben die Pflegequellen. `check` erkennt Abweichungen; `build` aktualisiert die Ausgaben.
- Der Client benötigt nur die Standardbibliothek. Spielabhängige Gymnasium-Räume und Aktionsmodelle verbleiben beim jeweiligen Spiel. Endpunkt ausdrücklich konfigurieren; keine Oxyd-Standardadresse übernehmen.

## Engineunabhängigkeit und Planung

- Verbindliche Zielarchitektur: [plattformübergreifende KI-Anbindungen und offizielle Unity-/Unreal-Integrationen](docs/ai/INTEGRATION_CONCEPT.md). Aufgaben und Abnahmen: [Roadmap](docs/ai/ROADMAP.md), einschließlich [Öffentlichkeitsarbeit und Community](docs/ai/COMMUNITY_PLAN.md). Planung nicht als verfügbare Funktion darstellen; private Anwendungsfälle bleiben intern.
- Bolo 1986 ist der erste vollständige Referenzpilot für Browser-Agent, Aufzeichnung, Training und lokale Modellbereitstellung. Oxyd dient weiterhin als Migrationsquelle; seine umfassende Agentenintegration und kooperative Agenten sind spätere Ausbaustufen.
- Das interne Konzept unter `dev/docs/internal/agenten-konzept.de-DE.src.md` enthält die beauftragten Ziele, Varianten, Arbeitspakete und Unity-Gegenprüfung. Es ist vom öffentlichen Git/Export ausgenommen. Freigegebene interne Dokumente können über `private:prepare` und `private:publish` in das getrennte private Repository übertragen werden; Konfiguration und Grenzen stehen in `dev/docs/private-concepts.de-DE.src.md`. Pflegequelle nicht mit einer bereits implementierten Produktspezifikation verwechseln.
- Protokoll und Fähigkeiten von Engine, Agentenlaufzeit und Transport trennen. Keine DOM-, Chrome-, WASM-, Pixelgrößen- oder Bolo-Eingabepflicht in allgemeine Erweiterungen einbauen. Die bestehenden 0.2.0-Grenzen ausdrücklich nennen; seedlose oder nichtdeterministische Profile nicht vortäuschen.
- `solo-clock.mjs`, `validation.mjs`, `protocol-version.mjs`, `gate.mjs` und `contract.mjs` ohne Node-/Browserimporte halten. Die Node-Hostimplementierung ist davon zu unterscheiden. Neue Zeitfunktionen mit `npm run test:clock` prüfen; `npm test` führt sie ebenfalls aus.
- Echtzeit erfordert Deskriptor-Opt-in, passende Adapterfähigkeiten und gültige `clock.slice`/`clock.neutral`-Funktionen. Einmalaktionen und Pausen sind Adapterwissen. Pro Sitzung genau eine Zeitautorität; keine zweite Uhr über einer eigenständig laufenden Engine starten.

## Browser-Pilot ab 0.7.0

- Bolo-Pilot und Voraussetzungen: `dev/docs/bolo-pilot.de-DE.src.md`. `serve:bolo-pilot` startet nur lokal mit ausdrücklich gesetztem `AIGCF_BOLO_ROOT`; `stop:bolo-pilot` stoppt nur diese Instanz. Originale Spielquellen und Assets niemals in den öffentlichen Export aufnehmen.
- Gemeinsamer Worker-Controller in `src/browser-agent.mjs` besitzt keine Engine-Uhr. Bolo-spezifische Schemas, UI und Darstellung bleiben unter `dev/pilots/bolo/`. Veraltete Worker-Antworten nach Pause/Abbruch/Neustart dürfen keine Eingaben mehr anwenden.
- `npm run test:bolo-pilot` prüft echten Browser-Worker und Node-Referenzgleichheit. Der ursprüngliche 0.7.0-Pilot enthält kein Training; das spätere Training ist ein separater Ablauf. Pilotprofil privilegiert, Diagnoseprotokoll kein offizielles Replay oder Trainingsdatensatz.

## Bildablage

- SVG-Signets liegen ausschließlich unter `assets/logo.svg`, `assets/logo-black.svg` und `assets/logo-white.svg`.
- Die vorhandenen Social-Preview-Bilder liegen unter `assets/social-preview/`; `AIGCF-social-preview-v2.jpg` ist die kompakte zweite Fassung, die PNG-Dateien bleiben erhalten. Diese Rasterbilder verwenden eine andere Wortmarkengestaltung als das geometrische SVG-Signet; eine gestalterische Vereinheitlichung ist noch offen.
- AIGCF-Grafiken nicht in nutzenden Spielprojekten ablegen. README und µGulp referenzieren weiterhin das vorhandene SVG-Signet.

## Paketintegration ab 0.8.0

- Bolo und OxydClassics beziehen die gemeinsame Laufzeit aus dem lokalen npm-Paket `aigcf`. Details und Abgrenzung der Hostdienste: `dev/docs/integration.de-DE.src.md`. Keine Submodule oder handgepflegten Kopien des Frameworkkerns.
- `package.json.files` ist die Laufzeit-Paketgrenze; `dev/public-files.json` betrifft dagegen das öffentliche Entwicklungsrepository. Beide prüfen. Browserartefakte in Bolo reproduzierbar aus der installierten Paketversion bauen.
- Erweiterte Verträge, Kursauswertung, Ranglisten, Heatmaps und Mehrspieler-Kern sind nun übernommen. Oxyd-Zieladressen, Zugangsdatenbeschaffung, Pausensemantik und Spieladapter bleiben im Host. Historische Migrationsberichte beschreiben jeweils den ausdrücklich genannten damaligen Stand.

## Replay-Training ab Entwicklungsstand 0.10.0

- Der getrennte Trainingspilot steht in `dev/docs/bolo-learning.de-DE.src.md`. Seine Bolo-Merkmale und CPU-Inferenz bleiben in `dev/pilots/bolo-learning/`, nicht im engineunabhängigen Kern.
- Nur verifizierte Replay-/Beobachtungs-/Aktionspaare zum Training verwenden. Ganze Partien nach vorab festgelegten Seeds in Training, Validierung und Test trennen. Testspiele nicht zur Modellauswahl verwenden; nach Auswertung für weitere Entwicklung neue Test-Seeds reservieren.
- Modelle und Datensätze bleiben unter `.local/bolo-learning/`. Aktionsfehler, Punkte, Ballverluste und Stillstand getrennt beurteilen. Ein trainiertes Modell ist nicht automatisch ein besserer oder online lernender Spielbot. Der erste Modellstand ersetzt keine bestehende Spielintegration.

- Ab 0.11.0 ergänzt `bolo-obstacles-stall/2` aktuelle Hindernisabstände, kausale Stillstandsmerkmale und zeitliche Eingaben. Korrekturziele aus Lehrerabfragen ausdrücklich von tatsächlich ausgeführten Replay-Aktionen unterscheiden. Vorherige Modelle bleiben mit ihrem ursprünglichen Schema ausführbar. Korrektursteuerung nie heimlich dem getesteten Netz zuschalten.


## Lizenz- und Kennzeichenpflege (16.12.2026)

LICENSE, RIGHTS.md und THIRD_PARTY_NOTICES.md im Projektstamm sind die
Pflegequellen. Bei Git-/Pages-Export mitnehmen; keine pauschale Open-Source-
Lizenz hinzufügen. Historische Copyright- und Warenzeichenhinweise unverändert
erhalten. Nichtverlängerung einer Registrierung ist kein Verzicht auf etwaige
fortbestehende Titel- oder Kennzeichenrechte. Fremdlizenzen und bereits wirksam
eingeräumte Rechte erhalten. Vor kommerzieller Relizenzierung Rechtekette prüfen.

- Gezieltes Nachtraining ab 0.12.0: Verlustfenster dürfen ausschließlich die Offline-Auswahl und Gewichtung beeinflussen, nicht Modellmerkmale. Reine Lehrerabfragen in `query-only`-Aufnahmen nicht als ausgeführte Rettungen bezeichnen. Bei paralleler Spielentwicklung einen eingefrorenen lokalen `AIGCF_BOLO_DOCS`-Stand für Aufnahme und Vergleich verwenden.

- Gegenproben ab 0.14.0: Alternative Aktionen nur in isolierten Kopien der Originalphysik mit identischem Zufallszustand vergleichen. Den begrenzten Horizont ausweisen. Modell- und Checkpointauswahl ausschließlich anhand getrennter Validierung vor dem Test einfrieren. Schema 3 benötigt aktuelle Schlägerbewegung, Reibung und Gravitation. Die gelernte Manöverauswahl enthält einen eingefrorenen Vorgänger und feste Kandidaten; keine Gegenproben oder Lernschritte in der Browserlaufzeit.

## Native-Messaging-Pilot ab 0.15.0

- Der lokale Bolo-Pilot bietet optional einen nativen Regelbot-Prozess. Installation und Grenzen: `dev/docs/bolo-native.de-DE.src.md`. Browser-Worker bleibt als Alternative erhalten; der veröffentlichte Bolo-Adapter bietet inzwischen auch den lokalen Dienst.
- Native Messaging transportiert das Pilotprofil `bolo-tracking-observation/1`. Bestehende Gate-Freigaben und BrowserAgent-Aktionsfristen weiterverwenden.
- Keine Ports öffnen, beliebige Befehle entgegennehmen oder lokale Pfade über Seiten-Nachrichten auswählen. Host nur für eine explizite Erweiterungs-ID registrieren. stdout ausschließlich für binär gerahmte JSON-Nachrichten.
- Vorbereitung schreibt nur `.local/bolo-native`. Tests dürfen eine zuvor nicht vorhandene Testregistrierung anlegen und müssen sie anschließend entfernen. Kein produktives Browserprofil verändern.

## Unabhängige Chrome-Versionierung

- Die Chrome-Erweiterung hat eine eigene Pflegequelle `dev/pilots/bolo-native/RELEASES.json` und beginnt unabhängig vom Framework mit `0.1.0`. Neueste Version zuerst; gleiche Eintragsstruktur, i18x-Release-Notizen und Veröffentlichungszeit mit Uhrzeit wie im Stamm.
- `manifest.json.version` muss dieser eigenen Historie entsprechen. `check` und `beta:prepare` prüfen das. Framework-Änderungen allein erhöhen die Erweiterungsversion nicht; Änderungen an der ausgelieferten Erweiterung schon.
- Framework-/Dienstversion, Erweiterungsversion und Native-Messaging-Protokollversion getrennt halten. Die Beta-Metadaten dokumentieren beide Produktversionen. Auch eine nur vorbereitete Beta braucht Datum und Uhrzeit nach derselben Regel; das Datum ist keine Store-Einreichung.

## Installierbare Native-Beta ab 0.16.0

- Dienstpaket und Store-Erweiterung separat bauen: `beta:prepare`. Anleitung und Grenzen in `dev/docs/bolo-native.de-DE.src.md`; Store-Unterlagen in `dev/docs/chrome-store-beta.de-DE.src.md`. Kein Store-Upload oder Einreichen durch den Build.
- Der Dienst enthält die fixierte Node-Laufzeit mit Herstellerprüfsumme und vollständiger Lizenz. Runtime-Updates nur mit neuer Herkunfts-/Hashprüfung. Die Erweiterung enthält keine Node-Binaries.
- Der öffentliche Bolo-Adapter bietet den nativen Dienst optional; Regelbot und Modell im Browser erhalten. Das native Pilotprofil bleibt spielbezogen.
- Native-Browsertests verwenden ein isoliertes Edge-Profil und eine vorher nicht vorhandene temporäre Edge-Registrierung. Die bestehende Chrome-Installation nicht überschreiben. Allgemeine Tests und Beta-Tests sequenziell ausführen, da die Exportprüfung `dist/` erneuert.
