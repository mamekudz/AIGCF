# Bolo-Referenzlauf mit Python

Entwicklungsstand AIGCF 0.20.0, noch nicht veröffentlicht. Dieser lokale Einstieg verbindet einen kleinen Python-Bot über den vorhandenen REST-Client mit dem echten Bolo-Adapter. Er erzeugt Ergebnis, zwei Replays, Replayprüfungen und einen Reproduzierbarkeitsnachweis. Browser, Erweiterung, GPU, Gymnasium und Oxyd-Checkout sind dafür nicht erforderlich.

Externe Tester verwenden vorzugsweise die [getrennten AIGCF-/Bolo-Testpakete](tester-install.en-US.md). Der zugehörige Installer richtet beide Projekte ein; `node run-bolo.mjs` startet danach denselben Ablauf. Die folgenden Einrichtungsschritte beschreiben alternativ den Entwicklungscheckout. Die Pakete sind lokal vorbereitet, noch nicht veröffentlicht.

## Voraussetzungen

Node.js ab 22.19, npm, Python ab 3.10 und diese AIGCF-Entwicklungsfassung sind erforderlich. Der Bot verwendet nur die Python-Standardbibliothek und das mitgelieferte SDK.

Für die manuelle Einrichtung wird ein vertrauenswürdiger vollständiger Bolo-Entwicklungsstand benötigt. Die öffentliche [Bolo-Spielausgabe](https://github.com/mamekudz/Bolo-Orignal-1986) enthält nach Prüfung am 17.12.2026 nicht `ai-challenge/engine.mjs`. Ein Klonen dieser Spielausgabe allein genügt daher nicht. Das separate Testerpaket liefert jetzt den vollständig ausführbaren Referenzadapter; seine Weitergabe und der Bezugskanal müssen vor Veröffentlichung freigegeben werden. Spielquellen und Assets werden nicht in das AIGCF-Paket aufgenommen oder automatisch heruntergeladen. Die jeweiligen Lizenz- und Rechtehinweise gelten weiter.

Ordnerstruktur für die bestehende lokale Paketabhängigkeit:

```text
workspace/
  AIGCF/                 # Diese Entwicklungsfassung
  Bolo/
    ai-challenge/        # engine.mjs, schema.mjs, reference.mjs, pixels.mjs, package.json
    classic1986/         # classic.mjs und view.mjs samt vorhandenen Abhängigkeiten
    bolo-1986/docs/      # stones.mjs und originale BOL-/SHL-Ressourcen
```

`AIGCF_BOLO_ROOT` bezeichnet immer den absoluten Pfad zu `Bolo/ai-challenge`, nicht die Spielseite oder deren `docs`-Ordner. Dieser Adapter lädt lokale JavaScript-Dateien; ausschließlich vertrauenswürdige Quellen verwenden.

## Einrichten und starten

Im AIGCF-Projektordner:

```sh
npm ci
npm run build
npm install --prefix ../Bolo/ai-challenge
```

Der letzte Befehl installiert die bereits in Bolo deklarierte Abhängigkeit `file:../../AIGCF`. Er wird einmalig bei der Einrichtung ausgeführt, nicht durch den Referenzlauf. Bestehende Spielquellen bleiben unangetastet. Der Lauf selbst verändert keine Bolo-Dateien.

PowerShell unter Windows:

```powershell
$env:AIGCF_BOLO_ROOT = (Resolve-Path ../Bolo/ai-challenge).Path
python --version
npm run example:bolo
```

POSIX-Shell unter macOS/Linux:

```sh
export AIGCF_BOLO_ROOT="$(cd ../Bolo/ai-challenge && pwd)"
python3 --version
npm run example:bolo
```

Bei anderem Python-Installationsort `AIGCF_PYTHON` auf die Interpreterdatei setzen, beispielsweise in PowerShell `$env:AIGCF_PYTHON = 'C:\Python312\python.exe'`. Die Variable enthält keine zusätzlichen Argumente. Der Starter setzt den SDK-Suchpfad selbst; eine globale Python-Paketinstallation ist nicht nötig.

Der Befehl startet einen eigenen Dienst auf `127.0.0.1` mit zufälligem Port, führt zwei getrennte Python-Läufe aus und prüft beide Replays. Level 1, Seed 7 und maximal 480 Entscheidungen zu jeweils vier Ticks sind festgelegt. Bei Spielende stoppt der Bot früher. Zum vorzeitigen Stoppen Strg+C verwenden. Der Starter beendet seinen Python-Prozess, schließt den Dienst und gibt die Schreibsperre frei; kein Hintergrunddienst und keine Erweiterungsregistrierung bleiben bestehen.

Dieser bewusste lokale Aufruf gibt das privilegierte `research`-Profil für den Bot frei. Die Regeln `tracking-1` stammen aus dem vorhandenen Bolo-Referenzbot und waren auf diesen bekannten Fall abgestimmt. Das ist öffentliche Übung, kein Blindtest, Training oder offizieller Wettbewerb. Eine Lösung ist keine allgemeine Leistungszusage.

## Ergebnis verstehen

Die JSON-Ausgabe enthält `directory`, `verified: true`, `reproducible: true`, `stopReason` und `result`. Im lokal geprüften Referenzstand löst der Bot den Fall mit `solved: true`, 323 Ticks, 81 Entscheidungen und 9.073 ms Simulationszeit. Reale Laufzeit und Dateinamen variieren. Ein anderer Spielstand kann andere Ergebnisse liefern; maßgeblich sind Enginekennung und Nachweise im Manifest.

Jeder Aufruf erzeugt einen neuen Ordner `.local/bolo-reference/run-*`:

| Datei | Inhalt |
| --- | --- |
| `replay.json` | Unveränderter AIGCF-Replayexport des ersten Laufs |
| `repeat-replay.json` | Replay einer zweiten frischen Sitzung mit gleichem Profil |
| `result.json` | Erstes Ergebnis einschließlich separat gemessener realer Laufzeit |
| `verification.json` | Beide vollständigen Antworten des vorhandenen Replayprüfers |
| `manifest.json` | Framework-/Protokoll-/Node-/Python-/zlib-Version, Plattform, Enginekennung, Bot-Hash, Profil, Abbruchgrund und SHA-256 der Artefakte |

`verified` bedeutet, dass der vorhandene Prüfer beide Replays gegen den geladenen Adapter nachgespielt und akzeptiert hat. `reproducible` vergleicht die beiden Replays ohne ausschließlich die Wandzeitfelder `elapsedMs` und `log[].atMs`; Eingaben, Beobachtungsprüfsummen, Ergebnis und Endzustandsprüfsumme müssen übereinstimmen. Es werden keine geänderten „normalisierten“ Replays als Originale gespeichert. Byteidentische Dateien und plattformübergreifender Determinismus werden nicht versprochen.

Die Ergebniskennzahlen enthalten gelöste Versuche, Ticks, Eingaben, Beobachtungen und Verluste gemäß Adapter. Sie sind keine separate Bolo-Punktewertung. Diese AIGCF-Replays sind nicht das native Browserformat `bolo-classic-1986/1` und können nicht einfach in den Browser-Replayviewer geladen werden. Sie enthalten auch keinen vollständigen Trainingsdatensatz.

## Gespeichertes Replay erneut prüfen

Den Platzhalter `run-ABC123` durch den ausgegebenen Ordner ersetzen:

```sh
npm run example:bolo -- --verify .local/bolo-reference/run-ABC123/replay.json
```

Es wird nur ein eigener Prüfdienst gestartet, keine neue Botpartie. Bei Erfolg enthält die Ausgabe `verification.valid: true`; Fehler führen zu einem Exitcode ungleich null. Derselbe Spiel-/Adapterstand und eine passende Laufzeit sind erforderlich. Keine automatische Reparatur oder Wiederholung fehlgeschlagener Spielaktionen.

Ein begrenzter Test ohne erwartete Lösung:

```sh
npm run example:bolo -- --steps 2
```

Er liefert acht Ticks und `stopReason: "step_limit"`. Ein gültiges Replay bedeutet nicht, dass die Aufgabe gelöst ist. Für eigene Botversuche zunächst `Action` in [bot.py](../pilots/bolo-reference/bot.py) lesen; der REST-Aufrufpfad bleibt im gemeinsamen SDK. Die Skriptoption `--url` ermöglicht eine eigene ausdrücklich gestartete kompatible REST-Instanz; der Schnellstart benötigt diese manuelle Einrichtung nicht.

## Fehlerhilfe und Prüfstand

- `AIGCF_BOLO_ROOT` fehlt: absoluten Adapterpfad und vollständige obige Struktur prüfen.
- `Cannot find package 'aigcf'`: Bolo-Paketinstallation und Nachbarordnerstruktur prüfen. Fehlende Spielressourcen lassen sich nicht durch Installation des Python-SDK beheben.
- Python fehlt: `AIGCF_PYTHON` setzen. Pro Python-Prozess gelten 120 Sekunden Gesamtfrist und 30 Sekunden pro REST-Aufruf.
- `rate_limit`: keine zusätzliche Anfrageflut erzeugen. Der Bot begrenzt Beobachtungen mit 75 ms Pause je Entscheidung; dies ändert nicht den Simulationstakt.
- `incompatible_replay` oder fehlgeschlagene Verifikation: Originaldatei, Enginekennung und Laufzeit aus dem Manifest vergleichen; Dateien nicht nachträglich passend machen.
- Schreibsperre belegt: anderen schreibenden AIGCF-Task abwarten. Eine Sperre niemals löschen, solange ihr Prozess läuft.

`npm run test:bolo-reference` prüft Python-/JavaScript-Aktionsparität, Replayvergleich und mit `AIGCF_BOLO_ROOT` den echten Ablauf samt Manipulationsablehnung und Stoppen. Ohne Spielpfad wird nur die Spielintegration ausdrücklich übersprungen. `npm test` enthält diese Tests. Lokal unter Windows x64, Node 22.19.0 und Python 3.12.10 geprüft; macOS/Linux und eine außenstehende Erstinstallation sind noch nicht abgenommen. Der Ablauf wird nicht als plattformübergreifender Agent aus Phase T2 ausgegeben.
