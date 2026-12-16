# AIGCF

<img src="assets/logo.svg" alt="AIGCF-Logo" width="112" height="112">

**In Entwicklung.** AIGCF ist noch kein fertig nutzbares Framework. Der aktuelle Stand enthält Projektwerkzeuge, Dokumentation und Veröffentlichungsvorbereitung. Die fachlichen Funktionen aus OxydClassics werden schrittweise übernommen und verallgemeinert; sie sind hier noch nicht als Laufzeit verfügbar.

## Projektbeschreibung

**AIGCF – AI Game Challenge Framework** soll eine gemeinsame, engineunabhängige Grundlage schaffen, um KI-Agenten in Spielen zu entwickeln, zu trainieren, zu testen und unter nachvollziehbaren Bedingungen zu vergleichen. Ausgangspunkt sind die AI-Challenge-Funktionen aus [OxydClassics](https://github.com/mamekudz/OxydClassics). AIGCF soll deren wiederverwendbare Teile für weitere Spiele und unterschiedliche KI-Clients zugänglich machen.

Ein Spieladapter verbindet die jeweilige Engine mit dem Framework. Er beschreibt Fähigkeiten, erlaubte Eingaben, Beobachtungen, Zeitmodell und Ergebnisse. Der gemeinsame Teil übernimmt Sitzungen, Berechtigungen, Kommunikation, Aufzeichnungen und Auswertung. So können Entwickler dieselben Werkzeuge mit verschiedenen Spielen verwenden, während Spielregeln und Darstellung beim jeweiligen Spiel bleiben.

Der vorgesehene Übernahmeumfang orientiert sich am vorhandenen Referenzprojekt:

- **Agenten und Schnittstellen:** gemeinsames Operationsregister, REST, WebSocket, MCP und Python-Anbindung.
- **Kontrollierter Spielzugriff:** Sitzungen, Beobachtung und Steuerung, Berechtigungsprofile, Widerruf und Abbruch.
- **Reproduzierbare Experimente:** Seeds, definierte Eingabe- und Zeitbudgets, versionierte Bedingungen und getrennte Trainings- und Evaluationsläufe.
- **Replays und Analyse:** Aufzeichnung, unabhängiges Nachspielen, Regressionen, Vergleichsansichten und geeignete Heatmaps.
- **Vergleiche und Challenges:** Übungsberichte, getrennte Wertungskategorien, Teilnehmer, Partnersuche und Mehrspielerabläufe.
- **Training und Transfer:** wiederverwendbare Abläufe für Lösungsprüfung und Strategievergleiche; spielspezifische Strategien verbleiben beim Adapter.

Diese Liste beschreibt die geplante Übernahme, keine bereits abgeschlossene AIGCF-Implementierung. Die Reife der einzelnen Funktionen wird bei der Migration anhand von Code und Tests geprüft. Insbesondere sind lokale Übungsberichte nicht mit einer unabhängig verifizierten offiziellen Wettbewerbswertung gleichzusetzen. Spielassets, private Konfigurationen, persönliche Aufzeichnungen und vertrauliche Aufgaben werden nicht in den allgemeinen Framework-Kern übernommen.

## Lokal arbeiten

Node.js ab 22 und Git installieren, dann im Projektstamm:

```sh
npm ci
npm run build
npm test
npm run tasks
```

`npm start` zeigt die erzeugte README als lokale Dokumentvorschau; die URL erscheint im Log. `npm stop` beendet nur diese Vorschau. Es gibt noch keinen Framework-Laufzeitserver.

| Aufgabe | Befehl |
| --- | --- |
| Projektinformationen und Release-Historie | `npx gulp info releases` |
| Git-Status und Veröffentlichungsziel | `npx gulp git:status` |
| Werkzeuge und Abhängigkeiten prüfen | `npx gulp check:dependencies` |
| Quellen, Versionen und Kataloge prüfen | `npm run check` |
| Dokumentationsänderungen anzeigen | `npx gulp docs:diff` |
| README erzeugen | `npm run docs` |
| Fehlende Übersetzungen melden | `npx gulp i18x:check` |
| Lokalen Übersetzungsbericht erzeugen | `npx gulp i18x:extract` |
| Öffentliches Paket erzeugen / prüfen | `npx gulp export` / `npx gulp export:check` |
| Git-Veröffentlichung vorbereiten | `npx gulp git:prepare` |
| Erzeugte temporäre Dateien bereinigen | `npx gulp clean` |

Die [Projektanleitung](CLAUDE.md) ist verbindlich. Die zentrale [Release-Historie](RELEASES.json) bestimmt die Version; Paketdateien werden dagegen geprüft. Die [Dateifreigabe](dev/public-files.json) bestimmt den Inhalt von `dist/public/`. Ein SHA-256-Manifest macht den Export prüfbar.

## Dokumentation und Sprachen

Die deutsche Pflegequelle ist `dev/docs/readme/de-DE.src.md`; `de-DE.md` hält den letzten übersetzten deutschen Stand. `en-US.md` enthält die englische Fassung. Der Build setzt die öffentliche README mit Englisch zuerst zusammen. Weitere Dokumentationssprachen sind noch offen: es-ES, fr-FR, ja-JP, ko-KR, ru-RU und zh-CN.

Programmtexte verwenden getrennt davon en-US als i18x-Quellsprache. Zielsprachen sind de-DE, en-US, es-ES, fr-FR, ja-JP, ko-KR, ru-RU und zh-CN. Fehlende Übersetzungen werden gemeldet und fallen zur Laufzeit auf Englisch zurück. Der Bericht in `.local/i18x-report.json` übersetzt nichts automatisch und verändert keine Vergleichsbasis.

Die [deutsche Handbuchgrundlage](dev/docs/handbook/de-DE.src.docx) beschreibt Projektziel, Übernahmeumfang, Architekturgrenzen, lokalen Einstieg und Migrationsprüfung. Sie wird direkt in Word gepflegt. Übersetzte Word-Sprachfassungen und die deutsche Vergleichsbasis sind noch nicht angelegt. Markdown und PDF werden später aus den jeweiligen Word-Sprachfassungen erzeugt; dazu sind Pandoc und LibreOffice in PATH erforderlich. Der vollständige Ablauf steht in der Projektanleitung.

## Sicherung und Veröffentlichung

Für `npx gulp backup:nas` unter Windows `MU_NAS_BACKUP` auf einen eigenen absoluten Zielordner setzen. Robocopy sichert inkrementell ohne Löschung zusätzlicher Zieldateien und ohne Abhängigkeiten, Laufzeitdaten oder temporäre Build-Artefakte.

`npx gulp git:prepare` verändert den Git-Index nicht. Erst der ausdrücklich gestartete Task `npx gulp git:publish` führt Commit und Push nach `mamekudz/AIGCF`, Branch `main`, aus. Unbekannte vorgemerkte Dateien und abweichende Repository-Ziele führen zum Abbruch. Die Einrichtung führt keinen Push aus.

Serverkonfiguration privat in `.local/server.json` pflegen: `host` als SSH-Hostalias, `root` als dedizierter absoluter Linux-Pfad und `healthUrl` als HTTPS-Adresse des veröffentlichten `manifest.json`. Schlüssel bleiben außerhalb des Projekts. Das Linux-Ziel benötigt SSH/SCP, Bash, tar, flock, sha256sum und GNU mv sowie eine vorhandene Webserverzuordnung zu `current`. Es ist noch kein AIGCF-Serverziel konfiguriert.

`server:prepare` prüft und packt nur lokal. `server:status` liest den Serverstand. Erst `server:publish` überträgt und aktiviert ein Release mit HTTPS-Hashprüfung und automatischer Rückschaltung bei Fehlern; `server:rollback` stellt den vorherigen Stand wieder her. Alte Releases bleiben erhalten. Diese Tasks installieren noch keinen Framework-Dienst. Ein Live-Deployment gehört nicht zur Einrichtung.

## i18x-Werkzeuge

Wie microGulp nutzt AIGCF die unveränderte Parserkopie von i18xe-sync 1.6.0 ohne das vollständige npm-Paket und dessen alte HTTP-Abhängigkeiten. Die Herkunft und Prüfsummen stehen in [dev/vendor/provenance.json](dev/vendor/provenance.json). Die Laufzeitübersetzung kommt aus `gulp-mu-gulp-api`. Parser und Task-Laufzeit laufen in getrennten Prozessen. Es findet keine Server-Synchronisation statt.
