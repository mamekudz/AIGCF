# Bolo-Replays lokal auswerten

> Dieser Bericht beschreibt den begrenzten Analyseadapter ab 0.9.0. Der separate Trainingspfad ist inzwischen vorhanden; aus beliebigen alten Replays entstehen dadurch nicht automatisch freigegebene Trainingsdaten. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

Entwicklungsstand AIGCF 0.9.0. Dieser erste Analyseadapter liest `bolo-classic-1986/1` mit Bolos eigenem `ReadReplay` und spielt die Datei zweimal mit der bestehenden Browser-Engine nach. Er verändert weder die Bolo-Quellen noch das Original-Replay. Noch kein Modelltraining, keine Änderung des gemeinsamen Protokolls 0.2.0 und keine neuen REST-/MCP-Endpunkte.

## Aufruf

Voraussetzungen: Bolo mit der Replay-Funktion unter `bolo-1986/docs/replay.mjs`, die installierte lokale Bolo-/Oxyd-Testumgebung mit Playwright und unter Windows Microsoft Edge. Die Referenzpfade folgen Bolos `ai-challenge/reference.mjs`.

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run replay:bolo -- 'C:\Pfad\Bolo-1986-Aufzeichnung.json'
npm run test:replay-bolo
```

Der Analyseadapter startet ausschließlich einen isolierten lokalen Browser mit den vorhandenen Spieldateien. Externe Anfragen und schreibende HTTP-Anfragen werden abgeblockt. Die Wiedergabe wird tickweise über eine nur im Testbrowser ergänzte Schnittstelle gesteuert. Änderungen der Referenzdateien während der Auswertung führen zum Abbruch. Alle verwendeten Spiel-/Engine-Dateien erhalten Prüfsummen im Bericht.

Die Ausgaben liegen unter `.local/replay-analysis/<Originaldigest>/<Analysedigest>/`: unveränderte `original.json`, tickweise `trace.jsonl` und `report.json`. Unterschiedliche Engine-/Analysefassungen bleiben durch eigene Ergebnisverzeichnisse getrennt. Diese Dateien sind nicht Teil des öffentlichen Exports. Der aktuelle Umfang ist auf 32 MB Eingabedatei und 20000 analysierte Ticks begrenzt; längere Aufzeichnungen erhalten einen ausdrücklich unvollständigen Analysebericht.

## Aussage der Ergebnisse

- `verification: repeatable-with-current-engine`: Zwei Durchläufe ergeben identische rekonstruierte Zustände. Das beweist keine Übereinstimmung mit der ursprünglich aufgezeichneten Partie, da das aktuelle Bolo-Format deren Enginehash und Endzustand nicht enthält.
- `completePlayback`: Die deklarierte Tickzahl wurde vollständig abgespielt. Das Dateiformat sagt nicht, ob die ursprüngliche Aufnahme vollständig oder vorzeitig beendet war. Bei 400000 Ticks wird zusätzlich das Erreichen der Recordergrenze gemeldet.
- `losses`: Übergänge von Spielbetrieb zu Ballverlust samt Tick, Fensterbeginn und Ball-/Schlägerdaten. Die Daten sind rekonstruierte Beobachtungen, keine ursprünglich protokollierten Agentenbeobachtungen.
- `movementWarnings`: In einem Fenster von 16 aktiven Ticks liegen mindestens 32 Einheiten angeforderte Bewegung, aber unter 2 Einheiten tatsächlicher Schlägerweg vor. Das ist eine Diagnoseheuristik, kein Nachweis einer Kollision mit einem Stein: Auch Randbegrenzung oder Spieleffekte können ursächlich sein. Ursache bleibt `unconfirmed`.

Nur während der Spielphase angewendete Bewegungen werden als Eingaben ausgewiesen. Fade-/Bereitschafts-/Verlustanimationen gehören ebenfalls zur globalen Bolo-Replay-Tickfolge, sind aber keine KI-Entscheidungen. Die Nachanalyse meldet keine vermeintlichen Worker-Timeouts: Anfragezeiten und verworfene Entscheidungen stehen nicht in der Datei.

`trainingReady` bleibt ausdrücklich `false`. Es fehlen Original-Engine-/Landschaftsprüfsummen, aufgezeichnete Beobachtungen, Steuerungsquelle je Tick, Worker-Entscheidungszeiten, Trainingsfreigabe und Original-Endzustand. `assisted` bedeutet lediglich, dass irgendwann KI beteiligt war. Rekonstruierte Zustände dürfen nicht ungeprüft als damals verfügbare Modelleingaben verwendet werden.

## Nächster Schritt zum lernfähigen Modell

Reale Regelbot- und menschliche Demonstrationsreplays sammeln und die Recorder-Metadaten gemeinsam mit Bolo erweitern. Danach die rekonstruierten Verlustfenster prüfen, zulässige Features und Episodengrenzen festlegen sowie Trainings-, Validierungs- und Testpartien trennen. Alternative Aktionen benötigen einen eigenen verifizierten Branching-Schritt. Erst danach folgt ein trainierbares Modell samt unabhängiger Bewertung; der bestehende Regelbot bleibt die Vergleichsbasis.

Die lokale Browserprüfung verwendet ausdrücklich eine synthetische Recorderdatei und prüft Wiederholbarkeit, Originalerhalt, Analysegrenzen und Fehlerablehnung. Sie behauptet keine Spielstärke oder Lernfähigkeit. Zusätzlich können reale über die Bolo-Oberfläche gespeicherte Dateien mit demselben CLI-Aufruf geprüft werden.
