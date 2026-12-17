# Erstes lernfähiges Bolo-Modell

> Aktueller Überblick (17.12.2026): Offline trainiertes Modell mit Schema 3 ist inzwischen in Bolo und dem lokalen Dienst auswählbar. Kein Online-Lernen oder GPU-Backend. Die folgenden Versuche sind historische Entwicklungsstände; ihre damaligen Aussagen über fehlende Integration gelten nur für den jeweils beschriebenen Schritt. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

Stand: Entwicklungsfassung 0.13.0. Der Pilot trainiert tatsächlich ein kleines neuronales Netz aus aufgezeichneten Entscheidungen. Das Training erfolgt offline in Python; das fertige Netz läuft lokal als JavaScript-Modul oder Browser-Worker. Während einer Partie ändern sich seine Gewichte nicht. Es gibt noch kein Online-Lernen, Reinforcement Learning oder produktiv eingebautes Modell. Die folgenden Abschnitte beschreiben die aufeinanderfolgenden Versuche; der jüngste Ablauf steht unter „Gezielte Fehlerfenster“.

## Daten und Beobachtungen

`dev/tools/bolo-learning.mjs` zeichnet mit dem vorhandenen Bolo-Spiel und dessen nativer Replay-Funktion vollständige Partien auf. Ein Begleitdatensatz enthält vor und nach jedem Tick die beobachteten Zustände, pro Entscheidung Beobachtung und Aktion sowie SHA-256-Prüfsummen der geladenen Quellen. Die Originaldateien des Spiels werden nicht verändert. Zusätzliche Instrumentierung wird ausschließlich im isolierten Prüf-Browser ausgeliefert; externe Netzwerkanfragen sind gesperrt.

Jede Aufzeichnung wird anschließend mit dem originalen Replay-Player wiedergegeben. Alle Zustände müssen exakt mit der Aufnahme übereinstimmen. Trainingslabels müssen den tatsächlich aufgezeichneten Bewegungen entsprechen. Aktionen gelten vier aktive Ticks, bei Phasenwechseln entsprechend kürzer. Dies ist ein synchroner Vergleich; die Auswirkung asynchroner Worker-Antworten im normalen Spiel ist damit nicht gemessen.

Das Bolo-spezifische Schema `bolo-ball-paddle/1` enthält acht Merkmale: Ballposition, Schlägerposition, Ballgeschwindigkeit und den relativen Abstand. Positionen werden durch 640 beziehungsweise 400, Geschwindigkeiten durch 16 und Abstände durch 80 geteilt. Das sind Adapterkonstanten, keine allgemeinen Framework-Anforderungen. Hindernisse, zukünftige Zustände und Spielausgänge fließen nicht in die Eingabe ein. Der Tick wird aufgezeichnet, aber in diesem ersten Merkmalsprofil nicht verwendet.

Der bisherige Regelbot liefert die Zielaktionen für Nachahmungslernen. Seine zeitabhängigen Schwingungen sind aus diesen acht Merkmalen nicht vollständig bestimmbar. Außerdem fehlen ihm selbst Hindernisbeobachtungen. Ein Netz kann dadurch widersprüchliche Zielbewegungen mitteln und bei eigenen Fehlern in Zustände geraten, die in den Beispielen fehlen. Kleine Vorhersagefehler garantieren deshalb keine gute Spielleistung.

Trainings-, Validierungs- und Test-Seeds werden vor der Aufnahme in `PLAN` festgelegt. Ganze Partien bleiben in genau einer Gruppe; es gibt keine zufällige Aufteilung benachbarter Frames. Zwölf Partien dienen dem Training, vier der Modellauswahl und sechs dem abschließenden Vergleich mit dem unveränderten Regelbot. Alle starten im ersten Level. Das prüft andere Seeds, keine Verallgemeinerung auf unbekannte Level.

Vorhandene reine Replay-Dateien ohne ursprüngliche Beobachtungs- und Entscheidungshistorie werden nicht nachträglich als verifizierte Trainingsdaten ausgegeben. Der ältere lokale Regelbot-Mitschnitt ist ausdrücklich ausgeschlossen. Der Pilot verwendet neu erstellte native Replays mit den notwendigen Begleitdaten. Für fremde oder menschliche Aufzeichnungen sind Herkunft und Nutzungsfreigabe gesondert zu klären.

## Reproduzieren

Voraussetzungen: Node.js ab 22, Python ab 3.10, die festgelegte NumPy-Version und die vorhandene lokale Bolo-/Oxyd-Browserprüfinfrastruktur einschließlich Playwright/Edge. `AIGCF_BOLO_ROOT` bezeichnet Bolos `ai-challenge`-Ordner. Dieser verweist derzeit über `reference.mjs` auf die vorhandenen Browserwerkzeuge; die Trainingsumgebung ist damit noch nicht unabhängig vom lokalen Referenzprojekt. Das exportierte Inferenzmodell benötigt diese Werkzeuge nicht.

PowerShell im AIGCF-Projektstamm:

```powershell
python -m pip install -r dev/tools/requirements-learning.txt
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run learn:bolo -- collect .local/bolo-learning/pilot-002
npm run learn:bolo -- train .local/bolo-learning/pilot-002
npm run learn:bolo -- evaluate .local/bolo-learning/pilot-002
npm run learn:bolo -- bundle .local/bolo-learning/pilot-002
npm run test:learning-bolo
```

Für einen anderen Python-Interpreter `AIGCF_PYTHON` setzen. Ein neuer Versuch benötigt einen neuen Zielordner. Die Befehle überschreiben keine bestehenden Ergebnisse. Nach einem abgebrochenen Versuch einen neuen Ordner verwenden. Die NumPy-Version ist festgelegt; für einen exakten Vergleich zusätzlich die im Manifest aufgeführten Spiel- und Botquellen unverändert halten.

Der Trainer verwendet ein Netz 8 → 32 → 32 → 2 mit Tanh, Adam, Batchgröße 128, höchstens 250 Epochen und festem Zufallsseed. Ausgewählt wird ausschließlich anhand des Aktionsfehlers auf den Validierungspartien. Gewichte und Berichte bleiben in `.local/bolo-learning/`; sie werden nicht automatisch veröffentlicht. Die Testpartien dürfen nach Betrachtung der Ergebnisse nicht für weitere Modellauswahl wiederverwendet werden: Für einen neuen Entwicklungszyklus neue, vorab festgelegte Test-Seeds reservieren.

## Ergebnis des ersten Versuchs

Der lokale Versuch `pilot-001` umfasst 4.642 Trainings- und 1.567 Validierungsbeispiele. Gewählt wurde Epoche 249. Der mittlere quadratische Fehler auf den normalisierten Validierungsaktionen sank von 0,49414 vor dem Training auf 0,02757. Das belegt Lernen der Beispielaktionen, nicht erfolgreiche Spielbeherrschung.

Sechs getrennte Test-Seeds, jeweils höchstens 1.800 Spielticks pro Agent:

| Kennzahl, Mittelwert | Regelbot | Erstes Netz |
| --- | ---: | ---: |
| Punkte | 1.300 | 41,67 |
| Ballverluste | 2 | 0 |
| Höchster Levelindex, beginnend bei 0 | 0,83 | 0 |

**Dieser Modellstand ist nicht als Spielbot geeignet.** Weniger Ballverluste sind hier kein Qualitätsgewinn: Im Modell-Replay für Seed 359 steht der Ball ab ungefähr Tick 600 bei unverändert 50 Punkten still. Das Netz verliert damit Fortschritt, ohne einen Ball zu verlieren. Die vorhandene Kennzahl für blockierte Schlägerbewegung erkennt diesen Fall nicht. Künftig zusätzlich Ballstillstand und Fortschritt über Zeit messen.

Alle 28 Aufnahme-/Vergleichspartien wurden mit dem nativen Replay-Player gegen ihre aufgezeichneten Zustände geprüft. Python- und JavaScript-Vorhersagen unterscheiden sich maximal um 4,45 × 10⁻¹⁶. Ein echter Browser-Worker lieferte für 64 Prüfbeobachtungen identische gerundete Aktionen; dessen gemessene reine Inferenzzeit lag beim 95. Perzentil bei rund 0,1 ms. Das ist eine lokale Stichprobe einschließlich der Grenzen der Browser-Zeitauflösung, keine garantierte Laufzeit und keine Ende-zu-Ende-Latenz.

## Browserartefakt und Einbindung

`bundle` erzeugt nach erfolgreicher Auswertung den Unterordner `browser/` mit `model.json`, `policy.mjs`, `worker.mjs`, Trainings-/Vergleichsberichten und Prüfsummenmanifest. Es prüft, dass Modell und Browserquellen noch den ausgewerteten Dateien entsprechen. Das Modell umfasst rund 45 KB. Es benötigt zur Inferenz weder Python noch NumPy, WebGL oder WebGPU. Für dieses kleine Netz genügt die CPU; eine GPU-Umstellung ist nicht Bestandteil dieses Piloten.

Die drei Dateien unter derselben HTTP-Origin bereitstellen. Beispiel im Browser:

```javascript
const model = await fetch('./model.json').then((_response) => _response.json());
const worker = new Worker('./worker.mjs', { type: 'module' });
worker.postMessage({ type: 'initialize', model });
worker.onmessage = (_event) => console.log(_event.data);
worker.postMessage({
    id: 1,
    generation: 1,
    observation: {
        tick: 0,
        research: {
            ball: { x: 325, y: 293, vx: 0, vy: 0 },
            paddle: { x: 324, y: 323 }
        }
    }
});
// Stop the worker when the session ends.
// worker.terminate();
```

Initialisierung und Anfrage werden in dieser Reihenfolge verarbeitet. Die Antwort enthält `id`, `generation`, `action` und `inferenceMs`, bei Fehlern `error`. Der Spieladapter muss Aktionen weiterhin über den gemeinsamen BrowserAgent mit Pausen-, Abbruch- und Gültigkeitsprüfung anwenden. Ein Worker-Test allein ersetzt diese Integration nicht. Die bestehenden Bolo- und Oxyd-Spiele verwenden unverändert ihre bisherigen Agenten.

## Folgerung aus dem ersten Versuch

Zunächst die unvollständigen Beobachtungen verbessern: Hindernis-/Freirauminformationen, Ballstillstand und für eine saubere Nachahmungsbaseline die relevanten zeitlichen Merkmale. Danach Korrekturbeispiele für vom Modell selbst erreichte Fehlzustände sammeln und erneut trainieren. Fortschritt, Ballverluste und Stillstand getrennt auswerten. Bessere menschliche Replays oder ein verbesserter Lehrer können den schlechten Regelbot als einzige Zielquelle ergänzen. Erst ein nachweislich brauchbares Modell erhält eine wählbare Integration in das normale Spiel; keine automatische Ablösung des Regelbots durch diesen Versuch.

## Hindernisse und Korrekturtraining

Ab 0.11.0 ergänzt `observation.mjs` das Bolo-Profil `bolo-obstacles-stall/2`. Der gemeinsame Protokollkern und die aktiven Spielintegrationen bleiben unverändert. Alte Modelle mit `bolo-ball-paddle/1` sind weiterhin ausführbar; das neue Modell benötigt die erweiterten Beobachtungen.

Der Adapter liest ausschließlich den aktuellen sichtbaren Spielzustand: Positionen aktiver normaler Steine, Ball und Schläger. In acht Richtungen, beginnend rechts und dann im Uhrzeigersinn, misst er den freien Weg des Schlägerzentrums bis höchstens 96 Einheiten. Die Berechnung berücksichtigt den Schlägerumriss anhand der in `classic.mjs` geprüften Kollisionsgrenzen und die Spielfeldränder. Es handelt sich um eine geometrische Abstandsprobe in Einerschritten, nicht um eine Physikvorhersage mit Trägheit. Geister und bewegte Geschosse sind darin noch nicht enthalten. Beim nächsten Tick werden zerstörte Steine nicht mehr als Hindernis gemeldet.

Ein kausaler Monitor wertet nur abgeschlossene aktive Ticks aus:

- **Ballstillstand:** Mindestens 32 aufeinanderfolgende Ticks mit jeweils weniger als 0,05 Einheiten Ballweg. Gewöhnliche Richtungswechsel allein lösen ihn nicht aus.
- **Blockierung:** Über 16 Ticks insgesamt mindestens 32 Einheiten angeforderte Bewegung, aber unter 2 Einheiten tatsächlicher Schlägerweg. Dies meldet eingeschränkte Bewegung, keine bewiesene Kollisionsursache.
- **Fehlender Punktefortschritt:** Mindestens 128 aktive Ticks ohne Punkteänderung. Das ist eine Diagnose, nicht automatisch ein Fehler.

Nichtaktive Phasen und Levelwechsel setzen die Historie zurück; im pausierten Spiel wird sie nicht weitergeschaltet. Das Modell erhält die ersten acht Merkmale sowie zwei zeitliche Merkmale der Lehrersteuerung, acht normierte Freiraumabstände und drei Stillstandsmerkmale, insgesamt 21. Alle Eingaben sind beim Entscheidungszeitpunkt verfügbar. Rohhindernisse werden im Begleitdatensatz gespeichert; das Netz verwendet die daraus berechneten Abstände.

### Korrekturbeispiele

Eine separate heuristische Korrektursteuerung ergänzt die ursprüngliche Trackingstrategie. Sie variiert bei Ballstillstand den Anstoß, versucht unter einen nach unten entkommenen Ball zu gelangen und weicht bei blockiertem Weg in eine freiere Richtung aus. Diese Regeln sind Trainingshilfe, keine nachgewiesen optimalen Aktionen. Der eingefrorene Regelbot für den Abschlussvergleich wird nicht verändert.

Der neue Plan umfasst 24 Trainings- und acht Validierungspartien. In jeder Gruppe wechseln sich Demonstrationen der Korrektursteuerung und Rollouts des ersten Netzes ab. In dessen Rollouts übernimmt die Korrektursteuerung bei erkanntem Fehler zunächst 64 aktive Ticks; erneute Fehler verlängern die Übernahme. Auch nicht ausgeführte Zielaktionen werden am aktuell vom Lernermodell erreichten Zustand abgefragt. So entstehen zusätzliche Beispiele außerhalb der ursprünglichen Lehrertrajektorie.

`action` beziehungsweise `appliedAction` bezeichnet die tatsächliche, im nativen Replay geprüfte Aktion. `targetAction` beziehungsweise `target` ist die Zielaktion der Korrektursteuerung. `labelKind: supervisor-query`, `intervention`, `reasons` und `proposedAction` unterscheiden diese Herkunft ausdrücklich. Eine abgefragte Zielaktion wird nicht als tatsächlich ausgeführte oder durch eine Gegenprobe bewiesene erfolgreiche Aktion ausgegeben. Begleitdaten, Merkmalsberechnung, zeitliche Diagnose und Zielaktionen werden vor dem Training erneut geprüft.

### Erneut ausführen

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run learn:bolo -- collect-recovery .local/bolo-learning/recovery-next .local/bolo-learning/pilot-001/model.json
npm run learn:bolo -- train .local/bolo-learning/recovery-next
npm run learn:bolo -- evaluate .local/bolo-learning/recovery-next
npm run learn:bolo -- bundle .local/bolo-learning/recovery-next
npm run test:learning-bolo
```

Das Modell für die Rollouts wird mit Prüfsumme in den Versuch kopiert. Schema 2 trainiert ein Tanh-Netz 21 → 64 → 64 → 2. Die Auswahl erfolgt weiterhin ausschließlich anhand der Validierungsaktionen. Acht vorher reservierte neue Test-Seeds (`1201`, `1213`, `1223`, `1231`, `1249`, `1259`, `1277`, `1289`) vergleichen danach Regelbot, vorheriges Netz und neues Netz ohne Korrekturübernahmen. Alle drei erhalten dasselbe Budget von höchstens 1.800 Ticks. Keine dieser Testpartien fließt ins Training ein. Unterschiedliche Seeds können in Bolo dennoch gleiche Raumvarianten und ähnliche Spielverläufe ergeben; sie sind kein Beleg für eine breite Levelabdeckung.

### Browservertrag des neuen Modells

Auch dieses Modell läuft ausschließlich mit JavaScript auf der CPU. Das Paket enthält zusätzlich `observation.mjs`. Ein späterer Spieladapter muss den Monitor bei jedem aktiven Tick mit dem aktuellen Snapshot und der zuvor tatsächlich angewendeten Aktion aktualisieren. Bei einer Entscheidung ergänzt er `research` um:

- `obstacles`: aktuelle aktive normale Steine als `{ x, y }`;
- `clearance`: Ergebnis von `Clearance(paddle, obstacles)`;
- `stall`: Ergebnis von `monitor.Observe(snapshot, previousAction)`.

`snapshot` enthält `phase`, `level`, `score`, `ball` und `paddle`. `tick` zählt aktive Ticks seit dem letzten `beginAttempt` (neuer Ball beziehungsweise Levelwechsel), nicht seit Beginn des gesamten Datensatzes. Dabei auch den Monitor zurücksetzen. Nur einmal pro Tick aktualisieren, nicht zusätzlich pro Worker-Anfrage. Initialisierung, Anfrage-/Generationsnummern und Lebenszyklus bleiben wie im ersten Browserbeispiel. Ohne diese Zusatzfelder ist das alte Beispiel nicht für ein Schema-2-Modell geeignet. Ein normaler Spieleinsatz mit asynchronem BrowserAgent bleibt ein gesonderter Integrationsschritt.

### Ergebnis des Korrekturdurchlaufs

Der abgeschlossene lokale Versuch heißt `recovery-002`. `recovery-001` wurde bei einer Prüfung der JSON-Darstellung von negativem Null abgebrochen; er enthält kein trainiertes oder ausgewertetes Modell. Die Prüfung normalisiert nun ausschließlich das für die Bewegung gleichwertige `-0`/`0`, ohne abweichende Aktionen zu tolerieren.

Der vollständige Datensatz enthält 8.456 Trainings- und 2.784 Validierungsbeispiele. Unter den Trainingsbeispielen liegen 1.118 Abfragen in erkannten Fehlerzuständen: 687 mit blockiertem Weg, 536 mit nach unten entkommenem Ball und 20 mit Ballstillstand; die Kategorien können sich überschneiden. In 1.811 Entscheidungen der Lernermodell-Rollouts wurde tatsächlich eine Korrekturaktion übernommen, einschließlich der anschließenden Übernahmefenster. Das sind keine 1.811 unabhängig nachgewiesenen erfolgreichen Rettungen.

Das ausgewählte Netz stammt aus Epoche 246. Der normalisierte Validierungs-Aktionsfehler sank von 0,27323 auf 0,000577. Anschließend wurden genau die acht vorab reservierten Test-Seeds ausgewertet, ohne Gewichte oder Korrekturregeln an diese Ergebnisse anzupassen:

| Mittelwert pro Testpartie | Regelbot | Erstes Netz | Neues Netz |
| --- | ---: | ---: | ---: |
| Punkte | 875 | 18,75 | 475 |
| Ballverluste | 2,625 | 0 | 3,125 |
| Ausgeführte Ticks | 1.760,625 | 1.800 | 1.483,125 |
| Als Ballstillstand erkannte Ticks | 324,125 | 1.313,625 | 631,125 |
| Als blockiert erkannte Schlägerticks | 692,25 | 0 | 138 |
| Ticks ohne Punktefortschritt seit mindestens 128 Ticks | 497,25 | 1.625,125 | 631,625 |

Das neue Netz verbessert sich deutlich gegenüber dem Vorgänger, bleibt aber hinter dem Regelbot. In drei von acht Partien steht der Ball weiterhin lange still. In den übrigen fünf endet das Spiel vor dem Ticklimit mit verbrauchtem Vorrat. Niedrigere absolute Stillstandszeiten entstehen damit teilweise auch durch kürzere Partien. Auch bezogen auf alle ausgeführten Ticks sinkt der Stillstandsanteil von rund 73 % beim Vorgänger auf rund 43 % beim neuen Netz; beim Regelbot sind es rund 18 %. Nichtaktive Animationsticks sind in diesem Nenner enthalten. Diese kleine Stichprobe erlaubt keine allgemeine Aussage über alle Bolo-Level.

Alle 32 Datensatzpartien und 24 Vergleichspartien wurden mit dem nativen Replay-Player gegen ihre während der Aufnahme erfassten Zustände geprüft. Die 64 Worker-Prüfbeobachtungen ergaben identische gerundete Aktionen wie im JavaScript-Hauptprozess. Der größte Unterschied zu Python betrug 5,82 × 10⁻¹⁶; das 95. Perzentil der reinen lokalen Worker-Inferenz lag bei rund 0,1 ms. Kein WebGL/WebGPU und keine Korrektursteuerung waren für die Modellentscheidungen im Test aktiv.

Bei der Abnahme wurde außerdem die ältere Kennzahl `constrainedMovementWindows` repariert: Die Lernlauf-Auswertung hatte deren Eingaben nicht mit dem Replay zusammengeführt und deshalb immer null gemeldet. Sie werden jetzt aus den tatsächlich aufgezeichneten Bewegungen ergänzt. Für diesen Versuch wurden ausschließlich die abgeleiteten Kennzahlen neu berechnet; das ursprüngliche Vergleichsprotokoll bleibt als `evaluation-before-movement-metric-fix.json` erhalten. `evaluation.json` nennt dessen Prüfsumme. Die korrigierten Sammlungsdiagnosen stehen separat in `collection-diagnostics.json`, damit das zum Training gehörende Manifest unverändert bleibt. Modellgewichte, Spiele, Punkte und die neuen Stillstandsmetriken wurden dabei nicht verändert.

Das geprüfte Paket liegt lokal unter `.local/bolo-learning/recovery-002/browser/`. Es ist ein experimentelles Modell, weiterhin ohne Freigabe als produktiver Spielbot. Der nächste Trainingszyklus sollte neue Korrekturdaten aus Fehlzuständen dieses neuen Netzes auf Trainings-Seeds sammeln, die seltenen Stillstandsbeispiele gezielt ergänzen und Ballrettung sowie Bewegung mit Trägheit besser abdecken. Dafür wieder neue Test-Seeds reservieren; die bereits ausgewerteten acht Seeds nicht zur weiteren Modellauswahl verwenden.

## Gezielte Fehlerfenster

Ab 0.12.0 sammelt `collect-targeted` gezielt Zustände des zuletzt trainierten Modells. In 16 von 24 Trainingspartien und fünf von acht Validierungspartien steuert dieses Modell allein. Lehreraktionen werden abgefragt, aber nicht angewendet. So erreichen die Aufzeichnungen auch länger anhaltende Stillstände und tatsächliche Verluste, die durch frühe Übernahmen sonst verdeckt würden. Die übrigen Partien dienen als Demonstrationen der unveränderten Korrektursteuerung.

`FocusExamples` wählt aus verifizierten Beispielen:

- Alle Entscheidungen höchstens 64 aufgezeichnete Ticks vor einem Verlust, Gewicht 6.
- Stillstandsentscheidungen ab 16 unbewegten Ballticks, Gewicht 4. Bis einschließlich 128 Stillstandsticks bleiben alle erhalten, danach nur jede 16. Entscheidung.
- Jede zweite blockierte Entscheidung, Gewicht 3.
- Außerhalb dieser Fälle jede vierte Entscheidung als normalen Kontext, Gewicht 1.

Die Kategorien haben diese Priorität. Ein späterer Verlust darf die Offline-Auswahl und das Gewicht beeinflussen, niemals die Eingabemerkmale des Modells. Die vollständigen Replays und Beobachtungen bleiben erhalten. `focus` und `weight` sind Trainingsmetadaten. Manifestprüfung rekonstruiert sowohl die Labels als auch die Auswahl. Abgefragte Korrekturaktionen bleiben heuristische Ziele, keine bewiesen erfolgreichen Rettungen.

Das Modell behält Schema 2 und die Architektur 21/64/64/2. Gradient und Validierungsfehler berücksichtigen nun die ausgewiesenen Gewichte; der Bericht nennt zusätzlich den ungewichteten Fehler. Die Modellauswahl erfolgt ausschließlich anhand des gewichteten Validierungsfehlers. Eine kleinere gewichtete Datenmenge ist deshalb nicht direkt mit der vorherigen ungewichteten Fehlerzahl vergleichbar.

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run learn:bolo -- collect-targeted .local/bolo-learning/targeted-next .local/bolo-learning/recovery-002/model.json
npm run learn:bolo -- train .local/bolo-learning/targeted-next
npm run learn:bolo -- evaluate .local/bolo-learning/targeted-next
npm run learn:bolo -- bundle .local/bolo-learning/targeted-next
```

Der feste Plan `TARGETED_PLAN` verwendet frische Trainings-/Validierungs-Seeds und reserviert vor der Aufnahme die Test-Seeds 3001, 3011, 3019, 3023, 3037, 3041, 3049 und 3061. Der Abschlussvergleich prüft das neue Netz, das zuletzt trainierte Modell und den eingefrorenen Regelbot ohne Lehrerübernahmen. Alle Partien starten weiterhin im ersten Level und besitzen höchstens 1.800 Ticks; gleiche Raumvarianten bei unterschiedlichen Seeds begrenzen die Aussagekraft.

Das Ergebnis ist zunächst ausschließlich ein lokales Browserpaket. Es erscheint dadurch nicht automatisch auf GitHub Pages. Eine veröffentlichte Modellauswahl im normalen Spiel ist ein eigener Integrations- und Veröffentlichungsschritt.

Bei parallelen Änderungen am Spiel kann `AIGCF_BOLO_DOCS` auf einen absoluten Pfad zu einer unveränderten lokalen Kopie des vollständigen Bolo-Ordners `docs` gesetzt werden. `AIGCF_BOLO_ROOT` bezeichnet weiterhin die lokale Werkzeugreferenz. Für Aufnahme und Vergleich dieselbe Kopie verwenden; ihre Dateiprüfsummen stehen weiterhin in den Beobachtungsdaten. Die Kopie gehört ausschließlich nach `.local/`, nicht ins öffentliche Paket. Die Prüfung bricht bei nachträglich veränderten geladenen Dateien ab.

Der lokale Lauf `targeted-001` wurde wegen einer parallel geänderten `index.html` abgebrochen, bevor ein Datensatz oder Modell fertiggestellt wurde. Für `targeted-002` wurden 42 Spieldateien unter `.local/bolo-learning/source-targeted-002/` eingefroren. Spielphysik, Steine, Replay-Modul und Spielsteuerung stimmen dabei mit dem vorherigen Korrekturversuch überein; geändert war die Startseite. Für eine Reproduktion dieses konkreten Versuchs zusätzlich setzen:

```powershell
$env:AIGCF_BOLO_DOCS = 'C:\Projects\AIGCF\.local\bolo-learning\source-targeted-002'
```

Der fertig gesammelte Datensatz umfasst 2.705 ausgewählte Trainingsbeispiele: 1.449 vor Verlusten, 318 während Ballstillstand, 60 bei Blockierung und 878 normale Kontextbeispiele. Die getrennte Validierung enthält 829 Beispiele (403/159/12/255 in derselben Reihenfolge). Die Gewichtung ersetzt keine zusätzlichen unabhängigen Partien. Ausgewählt wurde Epoche 249 anhand des gewichteten Validierungsfehlers 0,002256; der ungewichtete Fehler beträgt 0,003153. Die abschließenden Testspiele werden nicht für diese Auswahl verwendet.

### Ergebnis von targeted-002

| Mittelwert auf den acht neuen Test-Seeds | Regelbot | Vorheriges Korrekturmodell | Neues gezieltes Modell |
| --- | ---: | ---: | ---: |
| Punkte | 1.281,25 | 175 | 437,5 |
| Ballverluste | 2,125 | 0,625 | 5 |
| Ausgeführte Ticks | 1.800 | 1.740,625 | 1.237,25 |
| Als Ballstillstand erkannte Ticks | 158,625 | 1.457,625 | 0 |
| Als blockiert erkannte Schlägerticks | 481 | 162 | 10 |

In allen acht neuen Modellpartien tritt kein Ballstillstand nach dem festgelegten 32-Tick-Kriterium auf. Sie enden allerdings sämtlich vorzeitig mit verbrauchtem Vorrat. Das Modell erzielt auf denselben Seeds mehr Punkte als sein Vorgänger, rettet den Ball jedoch nicht zuverlässig und bleibt deutlich hinter dem Regelbot. Die zuvor berichteten 475 Punkte des Vorgängers stammen aus anderen Test-Seeds und dürfen nicht direkt mit 437,5 verglichen werden. Eine geringere Verlustzahl beim Vorgänger ist durch dessen häufige Stillstände ebenfalls kein Erfolgskriterium.

Alle 32 Sammlungs- und 24 Vergleichspartien wurden gegen native Replays geprüft. Python-/JavaScript-Vorhersagen unterscheiden sich maximal um 1,56 × 10⁻¹⁵; 64 Browser-Worker-Anfragen ergeben identische gerundete Aktionen. Die reine lokale Worker-Inferenz hat erneut ein 95. Perzentil von rund 0,1 ms. Der gleiche CPU-Browservertrag gilt unverändert; kein WebGL/WebGPU, kein Online-Lernen und keine Lehrerübernahme im Test.

Das Paket und der Ergebnisbericht liegen unter `.local/bolo-learning/targeted-002/`. Der vorhandene Spielbot und das vorherige Modell werden nicht ersetzt. Auf GitHub Pages gibt es dadurch noch keine Modellauswahl. Für den nächsten Lernschritt sollten die Zielaktionen zur Ballrettung anhand begrenzter Gegenproben auf Trainingszuständen überprüft oder durch bessere Demonstrationen ergänzt werden. Dieselben heuristischen Labels lediglich stärker zu gewichten hat die Ballverluste in diesem Versuch nicht behoben. Auch dafür neue Test-Seeds reservieren und die bereits ausgewerteten Partien nicht zur Modellauswahl verwenden.


## Integration in Bolo 2.4.0

AIGCF 0.13.0 stellt `aigcf/experimental/bolo-policy` und `aigcf/experimental/bolo-observation` ausdrücklich als experimentelle Paketexporte bereit. Bolos Build bezieht diese Module aus dem installierten Paket; die ausgewählten Gewichte werden dort als geprüftes, unveränderliches Artefakt mit SHA-256 gehalten. Der öffentliche Spielcode enthält keine Trainingsdaten.

Die Bolo-Oberfläche bietet Regelbot und trainiertes Modell targeted-002 zur Auswahl. Ein Wechsel stoppt die bisherige Steuerung. Start, KI-Pause, manuelle Übernahme und Taste B verwenden den gemeinsamen BrowserAgent. Das Modell bleibt CPU-basiert und lernt während des Spiels nicht weiter. Der Hinweis „experimentell“ beschreibt die weiterhin schwache Ballrettung. Die Browserintegration verändert die Spielphysik nicht. Die früheren Aussagen über eine fehlende Modellauswahl beschreiben den Stand vor diesem Integrationsschritt.

Die Auswahl ist mit Bolo 2.4.0 auf [GitHub Pages](https://mamekudz.github.io/Bolo-Orignal-1986/) veröffentlicht. Start, Pause, B, manuelle Übernahme und tatsächliche Modellantworten wurden auch auf der ausgelieferten Seite geprüft. Die oben beschriebenen Spielstärkegrenzen bleiben bestehen.

## Gegenproben und gelernte Manöver ab 0.14.0

`collect-counterfactual` prüft alternative Aktionen im Originalspiel: Der vollständige Physikobjektgraph einschließlich des gemeinsam verwendeten Zufallsgenerators wird je Alternative isoliert kopiert. Pro Alternative gelten vier Eingabeticks, anschließend für alle derselbe eingefrorene Modellvorgänger. Der Horizont beträgt 48 Ticks und endet früher bei Verlust oder Phasenwechsel. Eine Fingerabdruckprüfung sichert, dass die Gegenproben den laufenden Aufnahmezustand nicht verändern. Es gibt keine nachgebaute Ersatzphysik.

Kandidaten sind die Vorgängeraktion, die bisherige Korrekturheuristik, der eingefrorene Regelbot und neun feste Richtungs-/Neutralaktionen. Die Bewertung bevorzugt das Vermeiden beziehungsweise Verzögern von Verlusten, danach Punkte, weniger Stillstand und Blockierung sowie geringeren Abstand zum entweichenden Ball. Nur ein Vorteil von mindestens 25 Bewertungseinheiten ersetzt das bisherige Ziel. Diese begrenzte Gegenprobe beweist keine optimale Aktion oder dauerhafte Rettung.

Aufnahmen wechseln zwischen reinen Abfragen und tatsächlich ausgeführten Korrekturen. Native Replays prüfen die ausgeführten Aktionen vollständig. Bei reinen Abfragen muss auch die unveränderte Fortsetzung über den Prüfhorizont mit den tatsächlichen Folgezuständen übereinstimmen; bei Eingriffen werden die ersten vier Zustände der gewählten Alternative verglichen. Berichte enthalten die Ergebnisse aller Kandidaten sowie die vollständigen Verlaufsspuren von Ausgangsaktion und gewählter Aktion. Manipulierte Bewertungen oder Zielaktionen führen zum Abbruch der Datenprüfung.

Schema `bolo-counterfactual/3` ergänzt Schlägergeschwindigkeit, Reibung und Gravitation auf 26 aktuelle Merkmale. Zukunftsdaten aus den Gegenproben bleiben ausschließlich Trainingsziele. Alle geprüften Entscheidungen und jede vierte sonstige Kontextentscheidung werden übernommen, verbesserte Ziele erhalten Gewicht 4. Der konkrete Datensatz enthält 1.553 Trainingsbeispiele (327 verbesserte Ziele) und 374 Validierungsbeispiele aus 16 beziehungsweise vier vollständigen Partien.

Neben der direkten Bewegungsausgabe wird ein Netz 26/64/64/12 mit gewichteter Kreuzentropie trainiert: Es wählt zwischen zwölf Manövern, darunter der eingebettete eingefrorene Vorgänger. Im Browser werden nur aktuelle Beobachtungen, Kandidatenformeln und die beiden kleinen Netze ausgewertet. Dort laufen weder Gegenproben noch Training. Die Auswahl ist ein gelerntes Modell mit vorgegebenen Manövern, keine uneingeschränkte gelernte Bewegungsplanung.

Für jede Modellform werden der nach Validierungsfehler beste Stand und die Stände nach 75, 150 und 225 Epochen in den vier Validierungspartien geprüft. Das vorher festgelegte Auswahlmaß lautet `Punkte - 100 * Ballverluste - 0,1 * Ballstillstandsticks - 0,05 * Blockierungsticks`, gemittelt über die Partien. Erst danach wird die Modellform gewählt. Acht Kandidaten wurden insgesamt verglichen: Die direkte Ausgabe erreicht maximal 74,0, die Manöverauswahl in Epoche 227 erreicht 623,1375. Auswahlpläne, Prüfsummen und Ergebnisse stehen in `selection-plan.json`, `selection.json` und `family-selection.json`. Die Test-Seeds werden erst nach dieser Auswahl verwendet.

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
$env:AIGCF_BOLO_DOCS = 'C:\Projects\AIGCF\.local\bolo-learning\source-targeted-002'
npm run learn:bolo -- collect-counterfactual .local/bolo-learning/counterfactual-next .local/bolo-learning/targeted-002/model.json
npm run learn:bolo -- train-classifier .local/bolo-learning/counterfactual-next
npm run learn:bolo -- select .local/bolo-learning/counterfactual-next
npm run learn:bolo -- evaluate .local/bolo-learning/counterfactual-next
npm run learn:bolo -- bundle .local/bolo-learning/counterfactual-next
```

Diese Befehle reproduzieren das Verfahren mit dem festgelegten Plan; für neue Modellentscheidungen nach diesem Versuch neue Test-Seeds reservieren. `train` statt `train-classifier` erzeugt die direkte Bewegungsausgabe. Modellformen in getrennten Experimentordnern halten und nur anhand der Validierung auswählen. Bereits vorhandene Artefakte werden nicht still überschrieben.

Der aktuelle lokale Kandidat liegt in `.local/bolo-learning/counterfactual-classifier-001/`. Sein Browserpaket benötigt die zusätzlichen Bewegungsbeobachtungen aus Schema 3. Die veröffentlichte Bolo-Auswahl verwendet weiterhin Schema 2 und targeted-002; ein Austausch der Gewichte allein genügt deshalb nicht. Dieser Arbeitsschritt veröffentlicht keine neue Spielversion.

### Ergebnis von counterfactual-classifier-001

Auf den Trainingszuständen wurden 475 Gegenproben durchgeführt; 327 wählten ein besser bewertetes Ziel. In 35 Fällen vermied die Alternative einen Verlust innerhalb des begrenzten Horizonts, in 75 Fällen reduzierte sie Blockierungsticks. Diese Zahlen beschreiben den Lehrer, nicht die Erfolgsrate des trainierten Netzes.

Der abschließende Vergleich verwendet die zuvor unbenutzten Seeds 4507, 4513, 4517, 4519, 4523, 4547, 4549 und 4561, jeweils maximal 1.800 Ticks ab Level 1. Es gibt keine Lehrereingriffe oder Gegenproben während dieser Testpartien.

| Mittelwert auf denselben acht Test-Seeds | Regelbot | Vorgänger targeted-002 | Neue Manöverauswahl |
| --- | ---: | ---: | ---: |
| Punkte | 1.437,5 | 437,5 | 1.262,5 |
| Ballverluste | 2,125 | 5 | 4,75 |
| Ausgeführte Ticks | 1.800 | 1.219,75 | 1.496 |
| Ballstillstandsticks | 58,25 | 0 | 0 |
| Blockierungsticks | 605 | 10 | 54,375 |
| Partien mit verbrauchtem Vorrat | 0/8 | 8/8 | 6/8 |

Die Punkte steigen gegenüber dem Vorgänger um rund 189 Prozent. Die Ballrettung verbessert sich nur leicht und bleibt deutlich schlechter als beim Regelbot. Blockierungen bleiben gegenüber dem Regelbot gering, nehmen gegenüber dem früh scheiternden Vorgänger jedoch zu. Weder eine allgemeine Überlegenheit noch eine zuverlässig gelöste Hindernisvermeidung lässt sich daraus ableiten. Die gleichen Raumvarianten und die kleine Stichprobe begrenzen die Aussagekraft; der Test ist kein Nachweis für unbekannte Level.

Alle 20 Aufnahme-, 32 Validierungs- und 24 Testpartien wurden anhand nativer Replays geprüft. 64 echte Browser-Worker-Anfragen erzeugen dieselben Aktionen wie die lokale JavaScript-Auswertung. Python und JavaScript stimmen über alle zwölf Ausgaben bis auf maximal 7,11 × 10⁻¹⁵ überein. Das 95. Perzentil der reinen Worker-Inferenz beträgt auf dem Prüfgerät rund 0,3 ms. Die Spielvergleiche verwenden synchrone Steuerung; diese Laufzeitmessung ist kein Ende-zu-Ende-Latenztest der veröffentlichten Oberfläche.

Das geprüfte Paket liegt unter `.local/bolo-learning/counterfactual-classifier-001/browser/`; Modell-SHA-256: `898b82ce5b270389ff29b585cda08ea0ea38b0c46ba6bb2c2335283862e111d2`. Es läuft lokal auf der JavaScript-CPU, ohne WebGL/WebGPU und ohne Lernen während der Partie. Datensatz, Gewichte und Detailberichte bleiben lokale Arbeitsdaten. Build, öffentlicher Export und alle 63 Projekttests einschließlich Gegenproben- und Browserprüfungen sind erfolgreich.

### Veröffentlichung in Bolo 2.4.1

Der Modellstand counterfactual-classifier-001 ist seit Bolo 2.4.1 auf GitHub Pages auswählbar. Der Bolo-Adapter liefert die fünf zusätzlichen Bewegungswerte. Der bestehende Gulptask publish:classic1986 hat 59 Prüfungen bestanden und Commit 345e985aca2959f5f206261771670eb35ff8c3d8 veröffentlicht. Start, Pause, B, manuelle Übernahme und tatsächliche Modellaktionen wurden anschließend auf der öffentlichen Seite geprüft. Die oben beschriebenen Spielstärkegrenzen bleiben bestehen.
