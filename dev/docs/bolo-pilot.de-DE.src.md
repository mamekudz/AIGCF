# Bolo-Browser-Pilot

> Historischer 0.7.0-Pilot. Der separate Trainingspfad und die öffentliche Spielintegration wurden später ergänzt. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

Seit AIGCF 0.7.0 steht ein kleiner lokaler Browser-Bot zur Verfügung. Er verwendet unverändert `steer` aus `Bolo/ai-challenge/bot.mjs` (tracking-1, Standardparameter). Es findet kein Modelltraining statt. Die Regeln sind auf Level 1/Seed 7 abgestimmt; erfolgreiche Referenzläufe belegen keine allgemeine Spielbeherrschung.

## Start und Bedienung

Node.js ab 22, installierte AIGCF-Abhängigkeiten und das lokale Bolo-Projekt sind erforderlich. In PowerShell:

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run pilot:bolo
```

Die ausgegebene Loopback-Adresse im Browser öffnen. Level und Seed wählen, die Forschungsfreigabe aktivieren und „Start bot“ drücken. Ohne Freigabe startet kein Agent. „Pause bot“ beendet den Worker und gibt die Steuerung zurück; die Partie läuft weiter. „Abort bot“, Escape und Entzug der Freigabe verwerfen ebenfalls alle ausstehenden Aktionen. Erneutes Starten erstellt einen neuen Worker. „New game“ beendet die Steuerung und erzeugt einen frischen Spielzustand mit dem gewählten Seed.

Zum manuellen Spielen ins Spielfeld klicken und Maus oder Pfeiltasten verwenden. Ein Klick übernimmt auch bei laufendem Bot unmittelbar die Kontrolle. Bei Fokusverlust pausiert der Bot; bei verborgenem Dokument wird die Simulation eingefroren und keine Hintergrundzeit nachgeholt. Den Server über `npx gulp stop:bolo-pilot` gezielt beenden. Sein Kontrolltoken und Prozesszustand liegen ausschließlich in `.local/bolo-pilot.json`.

## Profil, Zeit und Grenzen

Dies ist ein **privilegierter Forschungspilot**, kein Blindtest und keine offizielle Wertung. Der Worker erhält ausschließlich das geschlossene Schema `bolo-tracking-observation/1`:

| Feld | Inhalt |
| --- | --- |
| `schema` | Schema-ID |
| `tick` | aktueller Simulationstick |
| `ball` | `x`, `y`, `vx`, `vy` aus dem Bolo-Zustand |
| `paddle` | `x`, `y` des Schlägers |

Score, Hindernisse, Zielsteine, Schlägergeschwindigkeit und vollständiger Spielzustand sind nicht Teil des Agenteneingangs. Die Beobachtungen und Aktionen werden mit dem gemeinsamen Schema-Validator geprüft. Der gemeinsame `Gate` prüft Forschungs-, Beobachtungs- und Simulationsfreigaben. Der Kanal ist ein lokaler Worker-Kanal; das begrenzte Beobachtungsschema ist keine behauptete Erweiterung des öffentlichen Replay-Protokolls 0.2.0.

Die Regeln liefern vier Ticks mit ganzzahligem `dx`/`dy` zwischen −16 und 16. Der Browser wendet diese tickweise an. Antworten gelten nur für ihre Anfragegeneration und den beobachteten Tick; veraltete Antworten werden verworfen. Ein ausbleibender Worker wird nach einer Sekunde bei der nächsten Anfrageprüfung beendet. Die Engine wartet nie auf eine Antwort; fehlende Eingaben ergeben neutrale Ticks.

Ein einziger Browser-Taktgeber führt die originale Spielrate von 35,6 Hz aus. Es gibt keine zweite gemeinsame Uhr über diesem Taktgeber. Pro Darstellungsframe werden höchstens acht Ticks nachgeholt; größere Hostpausen werden als `clockGaps` gezählt, nicht in eine neue Physikrate umgerechnet. Bei Überlast kann die Simulationszeit daher hinter der Wandzeit zurückbleiben. Die Anzeige nennt nominelle Spielrate, Bot-Ticks, Entscheidungen, veraltete Antworten und maximale Antwortlatenz; dies ist keine Leistungszusage für andere Geräte.

„Download local run log“ speichert höchstens die letzten 2000 synchronen Beobachtungs-/Aktionszeilen einschließlich tatsächlicher Eingabequelle, Profil, Agentenkennung und Quellprüfsummen. Das Format `aigcf-bolo-pilot-log/1` ist ein lokales Diagnoseformat, kein offizielles Replay oder freigegebener Trainingsdatensatz (`trainingPermission: false`). Ein vollständiger Recorder bleibt ein eigener Arbeitsschritt.

## Referenz und Prüfung

Die lokale Brücke übernimmt dieselben eindeutig geprüften Ausschnitte aus `classic1986/view.mjs` und dieselbe `bridge.js` wie der vorhandene Node-Adapter. Sie erzeugt daraus ein statisches Browser-ESM-Modul ohne `eval`. Originale Physik, Zeichnung, Startanimation und Zufallsziehungen bleiben erhalten. Nur die explizit benötigten Quellen und Assets werden vom lokalen Server angeboten; sie werden nicht in AIGCF kopiert oder öffentlich exportiert. Die normale Bolo-Seite bleibt unverändert. Geänderte Extraktionsanker erfordern eine neue Prüfung.

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
$env:AIGCF_REFERENCE_ROOT = 'C:\Projects\OxydClassics\ai-challenge'
npm run test:bolo-pilot
```

Vorher einen laufenden Pilotserver stoppen. Der Test verwendet die vorhandene Playwright-Installation des Referenzprojekts und unter Windows Microsoft Edge. Er prüft echte Browser-Worker, Start/Pause/Abbruch, manuelle Eingaben, Freigabeentzug, Fokusverlust, Reset und Quellintegrität. Für Level/Seed 1/7, 2/31 und 12/12345 vergleicht er jeweils 24 Entscheidungen sowie Beobachtungen und Endzustand mit dem unveränderten Node-Adapter. `npm test` prüft zusätzlich den Worker-Lebenszyklus unabhängig von Spielassets. `npm run test:reference` prüft weiterhin die bisherigen Schnittstellen gegen die Spiele.

## Verzögerte Antworten im öffentlichen Bolo-Spiel

Der gemeinsame `BrowserAgent` verwendet standardmäßig weiterhin `lateAction: "discard"`, auch im Referenzpiloten. Der öffentliche Bolo-Adapter aktiviert `lateAction: "remaining"`: Trifft eine Vier-Tick-Aktion zwei Ticks verspätet ein, werden nur die zwei verbleibenden Ticks angewendet. Vollständig abgelaufene Aktionen, Antworten früherer Worker-Generationen und Eingaben nach Pause oder Abbruch bleiben verworfen. Die ursprüngliche Gültigkeit wird niemals verlängert; die Engine wartet weiterhin nicht auf den Worker.

Die Taste **B** schaltet im öffentlichen Bolo-Spiel zwischen Bot und manueller Steuerung um, auch bei aktiver Mausbindung. Textfelder, Tastenkombinationen und automatische Tastenwiederholungen lösen keinen Wechsel aus. Die Schaltflächen bleiben verfügbar.
