# Erste Kernübernahme – AIGCF 0.3.0

> Historischer Extraktionsbericht für 0.3.0. Transporte, Timing und weitere Bausteine wurden später ergänzt. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

Ergänzung seit 0.4.0: Die lokalen REST-, WebSocket- und MCP-stdio-Transporte sind inzwischen übernommen. Details stehen in [transports.de-DE.src.md](transports.de-DE.src.md). Dieses Dokument beschreibt den ursprünglichen Kernschritt.

## Verfügbarer Umfang

Der schrittbasierte Einzelspieler-Kern selbst wurde aus `OxydClassics/ai-challenge` übernommen. Er benötigt keine Laufzeitpakete, Spielassets, Browser oder Serverkonfiguration. Node.js ab 22 ist erforderlich. Die Herkunftsdateien und ihre SHA-256-Prüfsummen stehen in `dev/migration-source.json`; sie dokumentieren den übernommenen Ausgangsstand, nicht die anschließend bearbeiteten AIGCF-Dateien.

- `Challenge`: serialisierte Sitzungen, Beobachtung, Eingaben, Neustart, Ergebnis und Schließen.
- `Gate`: explizit freigegebene Gruppen, feste Profile, Entzug von Berechtigungen und Aktivitätsprotokoll.
- `Contract`: gemeinsame Eingabe-/Ausgabeschemas, Operationsregister, OpenAPI und MCP-Werkzeugbeschreibungen.
- Replay-Export und unabhängiges Nachspielen einschließlich aller Versuche und Beobachtungsprüfsummen.
- Isolierte Vorhersagen für ausdrücklich freigegebene Forschungsprofile.
- `PracticeReport`: lokal nachgespielte Übungsberichte; `official: false` bleibt verbindlich.

Die zwölf Operationen sind `catalog`, `capabilities`, `create`, `observe`, `step`, `reset`, `result`, `export`, `verify`, `report`, `predict` und `close`. Grenzen des übernommenen Vertrags: vier Sitzungen, 20.000 Ticks, 2.048 Ereignisse, 100 Versuche und 512 Beobachtungen je Lauf. Die Eingabegrenzen pro Aufruf bestimmt zusätzlich der Adapter.

Beim Kernschritt 0.3.0 noch nicht übernommen: REST-/WebSocket-Server, MCP-Transport, Python-Client, Echtzeituhr, persistente Ranglisten, Heatmaps und Mehrspielerbetrieb. Schemas allein starten keinen Transport. `timing` und `heatmap` im Deskriptor werden ausdrücklich abgewiesen, ebenso Echtzeitsitzungen. Der vorhandene Oxyd-Adapter benötigt vor einer direkten Umstellung noch seine Timing-Erweiterung; die bisherigen Spiele bleiben deshalb auf ihren bisherigen Imports. Der Bolo-Adapter ist bereits ohne Änderung mit diesem Kern geprüft.

## Verwendung

Nach `npm ci` kann der Paketexport innerhalb des Projekts über `aigcf` importiert werden. Das Paket ist noch nicht auf npm veröffentlicht. Andere lokale Projekte können eine ausdrücklich konfigurierte Dateipaket-Abhängigkeit verwenden; diese Migration ändert ihre Abhängigkeiten nicht automatisch.

```js
import { Challenge, Gate, Contract, PRACTICE, PracticeReport } from "aigcf";
import { Rotation, DESCRIPTOR, SPEC } from "./dev/tests/fixtures/rotation.mjs";

const { registry } = Contract(DESCRIPTOR);
const gate = new Gate(registry, { enabled: PRACTICE });
const challenge = new Challenge({ adapter: new Rotation(), gate });
try {
    const { id } = await challenge.dispatch("create", SPEC);
    await challenge.dispatch("step", { id, inputs: [{ ticks: 1, rotate: 1 }] });
    const replay = await challenge.dispatch("export", { id });
    const report = await PracticeReport(challenge, replay);
    console.log(report);
} finally {
    await challenge.close();
}
```

Das Beispiel gilt für eine `.mjs`-Datei im Projektstamm. Der Rotationsadapter ist ausschließlich eine unabhängige Testhilfe, kein neues Produktspiel. Seine Eingaben enthalten weder Oxyd-Maussteuerung noch Spielassets.

Der vertrauenswürdige Adapter liefert `id`, `generation`, `engine`, `scoring`, `catalog`, `resolve(spec)`, `capabilities(research)`, `validateInputs(inputs)`, `countInputs(input)`, `score(history, rate)`, `open(profile)` und `close()`. Ein geöffneter Treiber bietet `renderer`, `call(operation, input)` und `close()`. Treiberoperationen sind `state`, `advance`, `observe` und `reset`. Zustände enthalten `tick`, `status`, `lives` und eine positive Simulationsrate `rate`; Beobachtungen enthalten PNG oder ein numerisches Raster. Ein optionales `interrupt()` muss laufende Adapterarbeit bei Berechtigungsentzug abbrechen können. Treiber müssen Schließen auch beim Abbruch unterstützen. Nicht vertrauenswürdige Clients erhalten nur Zugriff auf `dispatch`, niemals auf Adapter oder Verwaltungsobjekte.

## Kompatibilität und bewusste Änderungen

Die Paketversion 0.3.0 ist von `PROTOCOL_VERSION = "0.2.0"` getrennt. Bestehende Replay-Felder, Operationsnamen und öffentliche Methoden bleiben kompatibel; die niedrig geschriebenen Exporte der übernommenen Module bleiben ebenfalls erreichbar, etwa über `aigcf/protocol`. Der Hauptexport bietet zusätzlich die projektüblichen Namen `Contract`, `PracticeReport`, `Hash`, `Check`, `Fields`, `Integer`, `ValidateValue`, `GROUPS` und `PRACTICE`.

Protokollfehler bleiben stabile maschinenlesbare Codes. Bestehende englische API-Beschreibungen sind Vertragsmetadaten und werden nicht als neue lokale Bedienoberfläche ausgegeben. Neue Benutzeroberflächen müssen diese von übersetzbaren i18x-Programmtexten trennen.

Gegenüber dem Referenzstand schützt AIGCF wartende Aufträge und exportierte Header durch Kopien gegen spätere Änderungen des Aufrufers. Berechtigungsentzug schließt Sitzungstreiber auch ohne adapterseitiges `interrupt`; `close()` entfernt den registrierten Listener und verhindert weitere Aufträge. OpenAPI verwendet den relativen Serverpfad `/v1` und behält mehrere HTTP-Methoden desselben Pfades bei. Oxyd-Ranglistenziele und Zugangsdatenzugriffe sind kein Bestandteil des Kerns.

## Lokale Prüfung

```powershell
npm run test:challenge
npm test
$env:AIGCF_REFERENCE_ROOT = 'C:\Projects\OxydClassics\ai-challenge'
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run test:reference
```

Die normalen Tests benötigen keines der Spielprojekte. Die gesonderten Referenztests benötigen den ausdrücklich angegebenen Originalstand und prüfen dessen Prüfsummen, gemeinsame Metadaten, gegenseitige Replay-Verifikation und gleiche Übungsberichte. Mit `AIGCF_BOLO_ROOT` kommt ein Lauf mit dem echten Bolo-Adapter hinzu; ohne diese Angabe wird ausschließlich dieser zusätzliche Test als übersprungen gemeldet. Die Tests verändern keine Spielquellen und veröffentlichen nichts.

Für die erste Übernahme wurden zusätzlich die vorhandenen `practice-report.test.mjs` in OxydClassics und `report.test.mjs` in Bolo erfolgreich ausgeführt. Diese gezielten Regressionen ersetzen keinen vollständigen Test aller Spielvarianten. Weitere Übernahmen sollen erst nach entsprechender Vertrags- und Adapterprüfung die bisherigen Imports ersetzen.

## Dokumentationsstand

Dieses Dokument und die aktualisierte deutsche README-Pflegequelle beschreiben den Entwicklungsstand 0.3.0. Die öffentlichen README-Sprachfassungen und die Handbuchgrundlage beschreiben noch den veröffentlichten Ausgangsstand 0.2.0. Übersetzungsstände wurden bei dieser Entwicklungsänderung nicht vorgezogen; beim nächsten Dokumentations-/Veröffentlichungsschritt sind die Änderungen gezielt zu übernehmen. Es wurde keine deutsche Vergleichsbasis für dieses neue Dokument erfunden.

## Adapterkorrekturen ab 0.17.2

`resolve(spec)` muss ein Profil mit den Zeichenketten `landscape` und `variant` liefern. Die Felder sind historische Replay-Bezeichner, keine Verpflichtung zu einer bestimmten Spielarchitektur. Fehlende oder falsch typisierte Felder werden vor dem Öffnen des Treibers mit `invalid_profile` abgewiesen.

Bei `step` mit künftigem `atTick` erzeugt der Kern die Warteaktionen über `adapter.clock.neutral(ticks)`, alternativ `adapter.neutral(ticks)`. Ohne beide Funktionen bleibt für bestehende Adapter `{ ticks }` erhalten. Adapter mit weiteren Pflichtfeldern müssen eine neutrale Aktion liefern. Die Funktion gibt eine einzelne Eingabezeile zurück, deren validierte Tickzahl genau dem Argument entspricht. Wartezeiten werden anhand von `capabilities().limits.ticksPerCall` in getrennte gültige Schritte aufgeteilt und so im Replay aufgezeichnet. Alle Eingaben werden vor dem ersten Warteschritt validiert; endet das Spiel während der Wartezeit, wird die nachfolgende Aktion nicht mehr ausgeführt. Die bisherigen Sitzungsbudgets bleiben bestehen.

Fehler bei `interrupt()` oder beim Schließen eines Sitzungstreibers nach Berechtigungsentzug blockieren nicht dauerhaft den Dispatcher. Alle Treiber werden unabhängig geschlossen; weitere erlaubte Operationen warten auf den Abschluss aller Schließversuche. Der erste Fehler bleibt lokal als `cleanupFailure` (Typ `Invalid`, Code `cleanup_failed`, ursprünglicher Fehler als `cause`) erhalten und wird im Gate-Protokoll vermerkt. `Challenge.close()` versucht auch die übrigen Treiber und den Adapter zu schließen und meldet anschließend diesen Fehler. Ein fehlgeschlagenes Schließen ist damit diagnostizierbar, aber kein Nachweis einer tatsächlich freigegebenen Engine-Ressource.

## Konfigurierbare Adapterbudgets und Einstieg ab 0.18.0

`adapter.capabilities(false).limits` kann `ticks`, `events`, `observations`, `attempts` und `sessions` vorgeben. Ohne Vorgabe bleiben die bisherigen Werte 20000, 2048, 512, 100 und 4 erhalten. Alle Werte müssen positive sichere Ganzzahlen sein, sonst scheitert die Challenge-Erstellung mit `invalid_adapter_limits`. Die Werte werden beim Erstellen der Challenge kopiert und eingefroren; spätere Änderungen des Adapterobjekts oder Forschungsfreigaben erhöhen laufende Budgets nicht. `capabilities` und Übungsberichte weisen die tatsächlich wirksamen Grenzen aus. Beispiel:

```js
limits: { ticksPerCall: 240, ticks: 120000, events: 12000, observations: 5000, attempts: 100, sessions: 4 }
```

Tick- und Beobachtungsbudgets gelten kumulativ über alle Versuche; Reset setzt sie nicht zurück. Schrittbetrieb, terminierte Aktionen, Echtzeituhr und Replay-Prüfung verwenden dieselben Grenzen. Replaydateien dürfen ihre eigenen Grenzen nicht erhöhen: Zur Überprüfung eines längeren Laufs muss der prüfende Host selbst ausreichend konfigurierte Budgets besitzen. Unabhängige Transportgrenzen (insbesondere 4 MB Nachrichten) sowie `ticksPerCall` bleiben bestehen. Die Konfiguration kommt vom vertrauenswürdigen Adapter, nicht von einem Client-Aufruf.

`adapter.open(profile, options, spec)` erhält zusätzlich als drittes Argument eine isolierte Kopie der vollständigen validierten Sitzungsspezifikation einschließlich Seed und Level. Die bestehenden ersten beiden Argumente bleiben unverändert. Änderungen an dieser Kopie verändern weder Sitzung noch Replayheader. Auch Vorhersagen und Replayprüfungen öffnen Treiber über diesen Weg.

Ein vollständiger unabhängiger Beispieladapter liegt unter `examples/rotation.mjs`, der Ablauf unter `examples/rotation-demo.mjs`. Nach `npm ci` führt `npm run example:rotation` eine terminierte Aktion aus, exportiert das Replay und prüft es erneut (`verified: true`). Weder Bolo/Oxyd, Browser, private Dateien noch ein Server sind dafür erforderlich. Die Tests verwenden denselben Adapter statt einer zweiten Implementierung. Beide Beispieldateien sind auch Bestandteil des installierbaren Pakets.
