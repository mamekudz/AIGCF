# Getrennte Testpakete installieren

Entwicklungsstand 0.20.0, lokal vorbereitet und noch nicht veröffentlicht. Dieser Weg liefert den für den Python-Referenzlauf vollständig ausführbaren Bolo-Adapter separat von AIGCF. Ein Bolo-Entwicklungscheckout, Oxyd, Git, Browser oder eine Erweiterung sind beim Tester nicht erforderlich. Dies ist kein allgemeiner Agenteninstaller und kein vollständiges Bolo-Entwicklungs-/Portalpaket.

## Bezug und Paketumfang

Der Projektbetreiber bereitet einen zusammengehörigen Satz vor und stellt ihn erst nach ausdrücklicher Freigabe über einen vereinbarten Bezugskanal bereit. Aktuell existiert dafür keine neue öffentliche Downloadadresse. Keine URL erfinden und nicht stattdessen die öffentliche Bolo-Spielausgabe verwenden: ihr fehlt der benötigte Challenge-Adapter.

Alle folgenden Dateien desselben Satzes in einen Downloadordner übernehmen:

- `aigcf-0.20.0.zip`: ausschließlich freigegebene AIGCF-Dateien, Python-SDK, Bot, Werkzeuge, Dokumentation und npm-Lockdatei.
- `bolo-adapter-<Kennung>.zip`: separate Bolo-Quellen für Adapter, Brücke, Bildausgabe, Schema, Originalphysik, benötigte Rendererabschnitte und sechs Originalressourcen; einschließlich unveränderter Lizenz-/Rechtehinweise.
- `install.py`: Python-Installer und Prüfer.
- `release.json`: exakte Dateilisten, Paketgrößen und SHA-256, AIGCF-Version, Bolo-Quellhashes und Installerversion über SHA-256.
- `SHA256SUMS.txt` und `START-HERE.en-US.md`.

`release.json` ist die maßgebliche Zuordnung; keine Archive aus unterschiedlichen Sätzen mischen. Die Bolo-Kennung ist ein Inhaltsfingerabdruck einschließlich der generierten Paketverknüpfung, keine erfundene Spielreleaseversion. Spielquellen und Assets befinden sich weder im AIGCF-ZIP noch im AIGCF-npm-Paket. Die bestehenden Lizenzen bleiben unverändert; die Vorbereitung erteilt keine pauschalen Weiterverteilungsrechte.

Den SHA-256-Wert von `release.json` und `install.py` mit den vom Betreiber über den vereinbarten vertrauenswürdigen Bezugskanal bestätigten Werten vergleichen, **bevor** `install.py` ausgeführt wird. `SHA256SUMS.txt` unterstützt den Dateiabgleich, ersetzt aber keine vertrauenswürdige Herkunft und keine Signatur. Es gibt keinen automatischen Download oder Tracker.

## Voraussetzungen

Python ab 3.10, Node.js ab 22.19 und npm müssen im PATH verfügbar sein. Keine globalen npm-/Python-Pakete und keine Administratorrechte erforderlich. Während der Einrichtung benötigt `npm ci` Zugang zu den in der AIGCF-Lockdatei festgelegten Paketquellen; dieser Weg ist kein vollständig netzfreier Installer. Bolo wird aus dem separat erhaltenen ZIP bezogen, nicht von npm oder aus Entwicklerpfaden geladen.

## Prüfen, installieren, starten

PowerShell unter Windows, aus dem Downloadordner:

```powershell
Get-FileHash release.json -Algorithm SHA256
Get-FileHash install.py -Algorithm SHA256
python --version
node --version
npm --version
python install.py verify release.json
python install.py install release.json C:\AIGCF-Test
node C:\AIGCF-Test\run-bolo.mjs
```

POSIX-Shell unter macOS/Linux:

```sh
shasum -a 256 release.json install.py
python3 --version
node --version
npm --version
python3 install.py verify release.json
python3 install.py install release.json "$HOME/AIGCF-Test"
node "$HOME/AIGCF-Test/run-bolo.mjs"
```

Auf Linux kann `sha256sum` statt `shasum -a 256` verwendet werden. Die Befehle für macOS/Linux sind vorgesehen; tatsächlich geprüfte Plattformen stehen unten. Der Zielordner muss neu sein. Bestehende Ordner werden nicht überschrieben; für eine neue Version einen neuen Zielordner verwenden. Pfade mit Leerzeichen in Anführungszeichen setzen.

Der Installer prüft Archivhashes, vollständige Dateilisten, Datei-SHA-256 und sichere Pfade. Er lehnt Pfadüberschreitungen, symbolische Links, Fremdproduktpfade und unter Windows kollidierende Namen ab. Erst danach entpackt er getrennt nach `AIGCF/` und `Bolo/`. `npm ci --ignore-scripts` installiert AIGCF gemäß Lockdatei; Bolo erhält mit `npm ci --offline --ignore-scripts` ausschließlich die lokale Verknüpfung auf genau dieses AIGCF. Es werden keine Installationsskripte aus npm-Paketen ausgeführt. Die Prüfung startet noch keine Partie.

Bei Erfolg enthält `installation.json` den Zustand `ready`; Details stehen in `install.log`. Das Verzeichnis darf anschließend nicht verschoben werden, weil npm lokale Verknüpfungen anlegt. Bei einem Fehler bleiben Diagnose und eventuell Teildateien erhalten; `failed` ist kein erfolgreicher Abschluss. Ursache beheben und einen neuen Zielordner wählen. Keine automatische Löschung fremder oder bestehender Daten.

`run-bolo.mjs` setzt den Pfad zum mitgelieferten Bolo-Adapter selbst. Für einen abweichenden Python-Interpreter `AIGCF_PYTHON` auf dessen ausführbare Datei setzen. Der Lauf verwendet weiterhin die bestehenden Fristen, die lokale Schreibsperre, zwei frische Sitzungen und Replayverifikation. Strg+C stoppt ihn. Ergebnisdateien liegen unter `AIGCF/.local/bolo-reference/run-*`. Im geprüften bekannten Fall: 323 Ticks, 81 Entscheidungen, `verified:true`, `reproducible:true` und `solved:true`. Das ist privilegierte Übung, kein allgemeines Qualitätsversprechen.

Gespeichertes Replay erneut prüfen, den Pfad durch den tatsächlich ausgegebenen ersetzen:

```sh
node /path/to/AIGCF-Test/run-bolo.mjs --verify /path/to/AIGCF-Test/AIGCF/.local/bolo-reference/run-ABC123/replay.json
```

Ausführliche Ergebnis- und Replayerklärung: `AIGCF/dev/docs/bolo-quickstart.en-US.md` im installierten Paket. Gültige Replays sind weder ein vollständiger Trainingsdatensatz noch das native Browserreplayformat.

## Vorbereitung durch den Betreiber

Im AIGCF-Entwicklungscheckout mit vollständigem lokalen Bolo-Stand:

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
$env:AIGCF_TESTER_OUTPUT = 'C:\Projects\AIGCF-Tester-Kits'
npm ci
npm run tester:prepare
```

Die Quelle ist die explizite Liste `dev/tester-bolo-files.json`, keine rekursive Übernahme des Spielprojekts. Nur die Bolo-Paketlockdatei wird für das ausgelieferte AIGCF neu erzeugt; ursprüngliche Spielquellen und deren Lockdatei bleiben unverändert. AIGCF stammt aus `dev/public-files.json`. Archive, Installer, Manifest und Anleitung entstehen zusammen in einem neuen inhaltsbezogenen Unterordner des ausdrücklich gesetzten Ausgabeziels. Dieses muss außerhalb beider Quellprojekte liegen; Originaldateien werden nicht überschrieben. Die vorhandene AIGCF-Schreibsperre schützt den Vorbereitungstask.

ZIP-Einträge werden sortiert, mit fester Zeit und festen Dateirechten ohne Kompression geschrieben. Bei identischen Quellbytes entstehen identische Archivbytes; reale Maschinenpfade und Buildzeiten sind kein Teil des Manifests. Zwei getrennte Ausgabeziele ermöglichen den Hashvergleich. Nach Quelländerungen einen neuen Satz bauen und erneut installieren; niemals einzelne Dateien in einen bereits geprüften Satz austauschen.

Abnahme mit `$env:AIGCF_TESTER_SET = '<absoluter Pfad zu release.json>'` und `npm run test:tester`: neue Installation außerhalb der Quellprojekte, leerer npm-Cache, Pfad mit Leerzeichen, doppelte Installation abgewiesen, echter Bolo-Doppellauf und erneute Replayprüfung. Ohne `AIGCF_TESTER_SET` wird die vollständige Installationsabnahme ausdrücklich übersprungen; Archiv-/Grenzprüfungen laufen trotzdem. Der Installer testet nicht automatisch einen menschlichen Erstkontakt.

## Freigabestand und Grenzen

Keine Übertragung, Kontaktaufnahme, Storeinstallation oder Veröffentlichung durch `tester:prepare`. Vor späterer Weitergabe den konkreten Paketstand, Rechtehinweise, Prüfergebnis und Bezugskanal freigeben. Namen und Downloadadressen werden nicht als bereits veröffentlicht dargestellt.

Lokal geprüft: Windows x64, Node 22.19.0, Python 3.12.10. macOS/Linux, Betrieb ohne npm-Netzzugang und externe Erstinstallation durch einen unabhängigen Tester bleiben offen. Die vorhandene Native-Beta und zukünftigen plattformübergreifenden Agentenpakete sind getrennte Produkte.
