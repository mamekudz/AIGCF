> **AI / TDM:** Rights to mine protected AIGCF material for AI training are reserved, subject to LICENSE and its exceptions. Erlaubte private Agentenexperimente bleiben erlaubt. [Policy](TDM_POLICY.md) · [Machine-readable declaration](AI_POLICY.json).

> **License / Nutzungsrechte:** Free access is not permission to reuse code or assets. Kostenloser Zugang erlaubt keine freie Übernahme von Code oder Spielinhalten. See / siehe [LICENSE](LICENSE), [RIGHTS.md](RIGHTS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

# AIGCF

Prüfe Spielregeln oder vergleiche Agenten mit denselben kontrollierten Eingaben und einem gemeinsamen Replay-Protokoll über mehrere Implementierungen. AIGCF erwartet **Spieladapter, Sitzungsspezifikation und Eingabefolge** und liefert **Beobachtungen, Replays und Prüfergebnisse**. Das Protokoll vermeidet doppelte Testinfrastruktur; Spielregeln, Uhr und Zustandsdarstellung bleiben im Adapter. Vergleichbare Ergebnisse benötigen passende Seeds, Versionen und Eingabe-/Zeitsemantik. AIGCF übersetzt keinen Spielcode und beweist keine pauschale Gleichheit verschiedener Engines.

## Plattformumfang und Nachweis (0.35.1)

| Ebene | Implementierter / geprüfter Umfang | Grenze |
| --- | --- | --- |
| Host | Node.js 22+; lokale Windows-Tests; Prozessagent/Raster unter Ubuntu 24.04 in WSL2 | macOS ARM64/WebKit extern für 0.35.0 gemeldet; 0.35.1-Nachtest offen |
| Spielanbindung | Adapter-API, REST/WebSocket, MCP stdio, Python-Client; Browser-Worker-Pilot | Eigene Engine-Adapter und explizite Fähigkeiten benötigt |
| Unity | 2022.3.13f1 Windows-Editor/-Player, IL2CPP-Player, WebGL/WASM; lokale Browser-/HTTPS-/WSS-Fixtures | Keine Mobile-/Konsolen-/beliebige Projektabnahme |
| Unreal | 5.8.4 Windows-Editor, paketierter Player, PIE und Live-Uhr-Fixtures | Kein belegter Unreal-Build unter Linux/macOS/Mobile |
| Gemeinsames Ergebnis | Versionierte Eingaben, Beobachtungen und Replays | Keine allgemeine numerische JS-/C#-/C++-Gleichheit |

Nachweise und Einrichtung: [Unity](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/unity.de-DE.src.md), [Unity Web](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/unity-web.de-DE.src.md), [Unreal](https://github.com/mamekudz/AIGCF/blob/main/unreal/AIGCF/README.md), [Prozessagenten](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/process-agent.de-DE.src.md). Das sind frühere Projektabnahmen, keine neuen Engineläufe für diese README.

## Paketeinstieg ohne Spielinstallation

`aigcf` ist derzeit ein **privates lokales npm-Paket**, kein öffentlicher Registry-Release. Verwende den Quellcheckout oder ein vom Maintainer bereitgestelltes Archiv gemäß beiliegender Lizenz, kein fremdes Registry-Paket gleichen Namens. Für dieses Beispiel wird Node.js 22+ benötigt.

```sh
# In an AIGCF source checkout:
npm pack --ignore-scripts
# Copy aigcf-0.35.1.tgz into a fresh application directory, then there:
npm init -y
npm install ./aigcf-0.35.1.tgz
```

```javascript
// quickstart.mjs - node quickstart.mjs
import { Challenge, Gate, Contract, PRACTICE } from 'aigcf';
// Small, public fixture shipped in the archive; replace it with your game adapter.
import { Rotation, SPEC, DESCRIPTOR } from './node_modules/aigcf/examples/rotation.mjs';
const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: PRACTICE });
const challenge = new Challenge({ adapter: new Rotation(), gate });
try {
    const { id } = await challenge.dispatch('create', SPEC);
    await challenge.dispatch('step', { id, atTick: 3, inputs: [{ ticks: 1, rotate: 1 }] });
    const replay = await challenge.dispatch('export', { id });
    const check = await challenge.dispatch('verify', { replay });
    console.log(JSON.stringify({ solved: replay.result.solved, ticks: replay.result.ticks, verified: check.valid }));
    // {"solved":true,"ticks":4,"verified":true}
} finally {
    await challenge.close();
}
```

Dies prüft einen Replay mit demselben kleinen Adapter, keine Engine-Gleichheit. Für Implementierungsvergleiche eigene Adapter einsetzen und normalisierte Beobachtungen/Ergebnisse derselben versionierten Eingabefolge vergleichen. `gulp-mu-js2cs` kann vorgelagert ausgewählte native Methoden erzeugen; AIGCF prüft den daraus gebildeten Spieladapter und verarbeitet keine Compiler-Quellartefakte direkt.


<img src="assets/logo.svg" alt="AIGCF-Logo" width="112" height="112">

**In Entwicklung.** AIGCF ist noch kein vollständig nutzbares Framework. Seit 0.3.0 enthält es neben Projektwerkzeugen und Dokumentation einen ersten ausführbaren Kern aus OxydClassics: schrittbasierte Sitzungen, Berechtigungen, Operationsregister, Replay-Prüfung, isolierte Vorhersagen und lokale Übungsberichte. Seit 0.4.0 stehen außerdem lokale REST-, WebSocket- und MCP-stdio-Schnittstellen mit gemeinsamer Proxy-Brücke bereit. Seit 0.5.0 ist der [gemeinsame Python-Client](dev/docs/python.de-DE.src.md) verfügbar. Seit 0.6.0 stehen außerdem [Echtzeituhr und Zeitmessung](dev/docs/timing.de-DE.src.md) über explizite Adapterfähigkeiten bereit. Bolo 1986 ist der erste vollständige Referenzpilot; den aktuellen Unity- und Unreal-Fixtureumfang zeigt die Tabelle oben. Weitere Erweiterungen werden schrittweise übernommen.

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

Diese Liste beschreibt den gesamten geplanten Übernahmeumfang. Den tatsächlich verfügbaren ersten Kern, seine Grenzen und ein ausführbares Beispiel beschreibt die [Migrationsdokumentation](dev/docs/migration.de-DE.src.md). Bolo und OxydClassics verwenden seit 0.8.0 die lokale AIGCF-Paketabhängigkeit; kompatible Fassaden erhalten bestehende Importpfade. Insbesondere sind lokale Übungsberichte nicht mit einer unabhängig verifizierten offiziellen Wettbewerbswertung gleichzusetzen. Spielassets, private Konfigurationen, persönliche Aufzeichnungen und vertrauliche Aufgaben werden nicht in den allgemeinen Framework-Kern übernommen.

## Bolo im Browser ausprobieren

[Bolo Classic 1986 direkt spielen](https://mamekudz.github.io/Bolo-Orignal-1986/) · [Bolo-Repository](https://github.com/mamekudz/Bolo-Orignal-1986)

Das Bolo-Beispiel zeigt die lokale Browser-Anbindung von AIGCF. Über die KI-Schaltflächen lässt sich der Regelbot starten, pausieren oder die Steuerung manuell übernehmen. Der Bot läuft lokal im Browser; ein KI-Dienst ist dafür nicht erforderlich. Er verwendet feste Regeln und ist noch kein trainiertes oder selbstlernendes Modell. KI-unterstützte Partien reichen keine menschlichen Highscores ein.

Ab Bolo 2.2.0 schaltet zusätzlich **B** zwischen Bot und manueller Steuerung um, auch bei gebundener Maus. Der veröffentlichte Pages-Stand kann dem lokalen Entwicklungsstand nachlaufen.

## Lokal arbeiten

Node.js ab 22 und Git installieren; für die vollständigen Tests außerdem Python ab 3.10 (bei Bedarf `AIGCF_PYTHON` setzen). Dann im Projektstamm:

```sh
npm ci
npm run build
npm test
npm run test:challenge
npm run test:transport
npm run test:python
npm run test:clock
npm run tasks
```

`npm start` zeigt die erzeugte README als lokale Dokumentvorschau; die URL erscheint im Log. `npm stop` beendet nur diese Vorschau. Einen lokalen Framework-Dienst startet ein Adapter ausdrücklich mit `Listen`; die [Transportdokumentation](dev/docs/transports.de-DE.src.md) zeigt REST, WebSocket und MCP. Die Dokumentvorschau startet keinen Spieladapter.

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

## Lokaler Bolo-Browser-Pilot

Der Bolo-Pilot verwendet einen lokalen Browser-Worker mit Start, Pause, Abbruch, Taste **B** und manueller Übernahme. Spielphysik und Spieltakt bleiben unverändert. Neben dem Regelbot gibt es einen [Trainingspiloten](dev/docs/bolo-learning.de-DE.src.md) mit verifizierten Replays, Hindernis- und Bewegungsbeobachtungen, Stillstandserkennung und isolierten Gegenproben für Korrekturaktionen. Training, Validierung und abschließender Vergleich verwenden getrennte Partien. Einstieg und Beobachtungsschema: [Bolo-Pilot](dev/docs/bolo-pilot.de-DE.src.md).

Interne Konzepte bleiben vom öffentlichen Export getrennt. Die Tasks `private:prepare` und `private:publish` übertragen ausdrücklich freigegebene Dokumente in ein geprüftes privates Repository; siehe [private Konzeptpflege](dev/docs/private-concepts.de-DE.src.md).

## Paketintegration

Ab 0.8.0 verwenden Bolo und OxydClassics die lokale AIGCF-Paketabhängigkeit. Gemeinsame Kursauswertung, Ranglisten, Heatmaps und Mehrspielerabläufe sind zentral übernommen. Adapter und private Hostkonfiguration bleiben in den Spielen. Bolos veröffentlichte GitHub-Pages-Fassung bietet einen lokalen Browser-Regelbot mit manueller Übernahme. [Installation, Paketgrenzen und Abnahme](dev/docs/integration.de-DE.src.md).

In [Bolo auf GitHub Pages](https://mamekudz.github.io/Bolo-Orignal-1986/) sind Regelbot und das experimentelle Modell `counterfactual-classifier-001` auswählbar. Beide rechnen lokal auf der CPU. Das Modell wurde offline trainiert und lernt während der Partie nicht weiter. Auf acht neuen Test-Seeds erreicht es im Mittel 1.262,5 Punkte gegenüber 437,5 beim Vorgänger und 1.437,5 beim Regelbot. Die Ballrettung bleibt unzuverlässig; Details und Grenzen stehen im Trainingsbericht.

Die NAS-Sicherung verwendet `MU_NAS_BACKUP` oder `target` aus `.local/backup.json`. `npx gulp backup:check` zeigt den inkrementellen Sicherungslauf ohne Schreibzugriff; `npx gulp backup:nas` führt ihn aus. Zusätzliche Zieldateien bleiben erhalten. Abhängigkeiten, `.local`, Laufzeitdaten und temporäre Ausgaben werden ausgeschlossen. Die lokale NAS-Adresse gehört nicht in das öffentliche Repository.

## µGulp Ready: Entwicklungsaufgaben

<p align="center"><a href="https://microgulp.dev/en/ready/"><img src="https://microgulp.dev/assets/media/microgulp-ready.png" alt="µGulp Ready" width="110"></a></p>

Die Kennzeichnung bezieht sich auf die Entwicklungsaufgaben dieses Repositorys, nicht auf die Spiel- oder Paketlaufzeit. `releases` zeigt die zentrale Release-Historie mit `LogAccordion` als aufklappbare Ausgabe. Gruppen, Anzeigenamen und Beschreibungen unterstützen i18x; schreibende Tasks besitzen eine gemeinsame Sperre.

Voraussetzungen: Node.js ab 22, Git und `npm ci`; für die NAS-Sicherung zusätzlich Windows/Robocopy sowie `MU_NAS_BACKUP` oder `.local/backup.json` mit `target`. Ohne Dashboard: `npx gulp releases`, `npx gulp backup:check`, `npx gulp backup:nas`. Die CLI gibt die Release-Historie als Text aus. Die Sicherung ist inkrementell und löscht keine zusätzlichen Zieldateien; `backup:check` schreibt nicht.

Geprüft am 16.12.2026 mit AIGCF 0.14.1, gulp-mu-gulp-api 0.9.0, µGulp Internal 4.2.0 und Node.js 22.19.0 unter Windows im Cursor/Grok-Build-Host und auf der CLI: Release-Ausgabe, NAS-Vorschau und NAS-Sicherung. Ein fehlendes NAS-Ziel wird mit einem Konfigurationshinweis abgewiesen; Projektprüfungen decken diesen Fehlerfall ab. Keine Aussage über andere Betriebssysteme oder Hosts. Selbsterklärung nach den [µGulp-Ready-Anforderungen](https://microgulp.dev/de/ready/).

## Lokaler Chrome-Native-Messaging-Pilot

Ab Entwicklungsstand 0.15.0 kann der lokale Bolo-Pilot den Referenz-Regelbot optional in einem separaten Node-Prozess ausführen. Eine Manifest-V3-Erweiterung verbindet die ausdrücklich freigegebene lokale Spielseite über Native Messaging mit diesem Dienst. Browser-Worker bleibt Standard. Start, Pause, Abbruch, manuelle Übernahme und Verbindungsfehler sind lokal geprüft; der automatisierte Browsernachweis verwendet ein isoliertes Edge/Chromium-Profil mit vorab freigegebener Testseite. Zusätzlich sind die echte Installation, Symbolleistenfreigabe und Steuerung in Chrome 143 unter Windows geprüft. [Einrichtung, Architektur und Grenzen](dev/docs/bolo-native.de-DE.src.md).

## Installierbare Chrome-Beta

Die Chrome-Erweiterung **0.2.0** hat eine eigene Versionshistorie. Der lokale Windows-x64-Dienst **0.17.0** enthält seine Node-Laufzeit und benötigt keinen Projektcheckout. Beide Pakete liegen bei den [GitHub-Beta-Downloads](https://github.com/mamekudz/AIGCF/releases/tag/v0.17.0). Die Erweiterung wird vorerst entpackt im Chrome-Entwicklermodus geladen; noch keine Chrome-Web-Store-Einreichung.

Dienst-ZIP entpacken, `Install.cmd` starten und die Erweiterungs-ID aus dem Popup eingeben. Danach in [Bolo](https://mamekudz.github.io/Bolo-Orignal-1986/) den Tab über das Erweiterungssymbol freigeben, „Lokaler Dienst“ auswählen und starten. Pause, Taste B und manuelle Übernahme bleiben verfügbar. Im nativen Dienst sind Referenz-Regelbot und trainiertes Modell getrennt wählbar; kein Online-Lernen. Die bisherigen Browser-Agenten bleiben unabhängig davon nutzbar.

[Installation und lokale Abnahme](dev/docs/bolo-native.de-DE.src.md) · [Datenschutz](dev/docs/chrome-privacy.de-DE.src.md)

Veröffentlichungsablauf: `git:publish`, danach `beta:prepare` und ausdrücklich `beta:publish`. Der letzte Task prüft Quellcommit, Versionen und Prüfsummen, lädt zuerst in einen GitHub-Entwurf hoch und schaltet erst nach erfolgreicher Hashprüfung die Vorabversion frei. Er reicht nichts im Chrome Web Store ein.

Ab Entwicklungsstand **0.17.0** bietet der lokale Dienst zusätzlich das bereits trainierte Bolo-Modell. Mit Erweiterung **0.2.0** stehen in Bolo getrennte Optionen für den lokalen Regelbot und das lokale Modell bereit. Die Inferenz läuft auf der CPU im lokalen Dienst; kein Online-Lernen. Die Dienstpakete sind lokal und auf der öffentlichen Bolo-Seite in Chrome geprüft.

## Entwicklung mit KI-Werkzeugen

Verbindliche Regeln: [AGENTS.md](AGENTS.md). Das [anbieterunabhängige Projektgedächtnis](docs/ai/README.md) enthält Kontext, Architekturentscheidungen und die aktuelle Übergabe. Es wird mit jeder Aufgabe gepflegt.

Zum spielunabhängigen Einstieg: `npm run example:rotation` führt den [Rotationsadapter](examples/rotation.mjs) mit Replayprüfung aus. Adapterbudgets und die zusätzliche Sitzungsspezifikation sind in der [Kern-Dokumentation](dev/docs/migration.de-DE.src.md) beschrieben; Proxy-Zeitlimits in der [Transport-Dokumentation](dev/docs/transports.de-DE.src.md).
