# Gemeinsame Python-Anbindung – AIGCF 0.5.0

> Dieser Bericht beschreibt die Einführung in 0.5.0. Die Spielklassen nutzen inzwischen das gemeinsame SDK; Gymnasium bleibt spielbezogen. Siehe [Architektur und Status](../../docs/ai/ARCHITECTURE.md).

## Umfang

`python/aigcf` enthält den gemeinsamen REST-Client aus `OxydClassics/ai-challenge/python/challenge.py`. Er benötigt Python ab 3.10 und ausschließlich die Standardbibliothek. Er kann jede bereits unterstützte schrittbasierte Einzelspieler-Engine über deren AIGCF-Dienst bedienen. Spielregeln, Eingabeschemas und Assets verbleiben beim Adapter.

Die bestehenden Methodennamen und Schlüsselwortparameter bleiben erhalten: `capabilities`, `catalog`, `create`, `observe`, `png`, `step`, `sequence`, `predict`, `reset`, `result`, `timing` (ab 0.6.0), `export`, `verify`, `report`, `close` und der allgemeine Aufruf `call`. Sowohl `from aigcf import Challenge` als auch der bisherige Import `from challenge import Challenge` funktionieren. Die kompatiblen Methodensignaturen einschließlich `ticks`, `at_tick` und `**spec` nicht nachträglich umbenennen.

Der Client verwendet REST; er implementiert keinen zusätzlichen Python-WebSocket- oder MCP-Client. Die Sitzungen sind serverseitig gemeinsam: WebSocket- und MCP-Clients können eine mit Python erzeugte Sitzung weitersteuern. Dies wird mit echten lokalen Verbindungen und einer MCP-stdio-Brücke geprüft.

Noch nicht übernommen sind die Oxyd-spezifischen Spiel-, Gymnasium-, Mehrspieler- und Übungsdienstwrapper sowie Heatmaps. Diese benötigen Funktionen oder Spielkonventionen außerhalb des bislang migrierten Kerns. Die ursprünglichen Spielprojekte behalten ihre bisherigen Python-Imports.

## Installation und Verwendung

Ein vollständiger lokaler Bolo-Lauf mit kleinem Python-Bot, Ergebnis, wiederholtem Lauf und Replayprüfung steht ab Entwicklungsstand 0.19.0 im [englischen Schnellstart](bolo-quickstart.en-US.md) und der [deutschen Anleitung](bolo-quickstart.de-DE.src.md). Er benötigt den vollständigen Bolo-Entwicklungsstand, verändert keine Spielquellen und nutzt den bestehenden REST-Client.

Im AIGCF-Projektstamm zunächst `npm ci` und `npm run build` ausführen. Der Build erzeugt die Befehlstabelle und Python-Versionsdatei reproduzierbar. Danach kann der Client ohne Installation über den Suchpfad verwendet werden:

```powershell
$env:PYTHONPATH = (Resolve-Path .\python).Path
python -B -c "from aigcf import Challenge, __version__; print(__version__)"
```

Alternativ in einer eigenen Python-Umgebung installieren:

```powershell
python -m venv .local\python-env
.local\python-env\Scripts\python.exe -m pip install .\python
```

Der Paketbau verwendet setuptools; pip kann dafür Build-Werkzeuge herunterladen. Das installierte Paket selbst hat keine zusätzlichen Laufzeitabhängigkeiten. Die Version stammt aus `RELEASES.json`, nicht aus einer unabhängig gepflegten Python-Versionsnummer. Die Protokollversion bleibt 0.2.0. Das Paket wurde lokal als Wheel gebaut und installiert; eine Veröffentlichung auf PyPI ist damit nicht erfolgt.

Der Endpunkt muss ausdrücklich angegeben werden, beispielsweise über `AIGCF_URL` mit dem tatsächlichen `service.url` des laufenden Dienstes. Es wird kein Oxyd-Standardport übernommen. Das folgende Beispiel setzt den Rotations-Testadapter aus der Transportprüfung voraus; reale Spiele verwenden ihre eigenen Profile und Aktionen:

```python
import os
from aigcf import Challenge

with Challenge(os.environ["AIGCF_URL"], timeout=30) as client:
    client.create(game="rotation", generation="rotation-v1", bank="sample",
                  platform="virtual", level=1, seed=9, mode="reasoning")
    state = client.step(ticks=1, rotate=1)
    replay = client.export()
    assert client.verify(replay)["valid"]
    report = client.report(replay)
    assert report["official"] is False
```

`create` schließt eine vorherige Sitzung dieses Clients. `close` und das Ende des `with`-Blocks schließen die aktuelle Sitzung. Vorher benötigte Replays und Ergebnisse exportieren. `png()` dekodiert eine PNG-Beobachtung in Bytes; ein reiner Rastermodus liefert stattdessen Daten über `observe()` und unterstützt keine PNG-Ausgabe.

`sequence(inputs, at_tick=...)` übergibt die Zeitangabe als Protokollfeld `atTick`. Zulässige Aktionen und Budgets kommen vom Spieladapter; das SDK erfindet keine allgemeinen Maus- oder Tastaturaktionen. `predict` benötigt weiterhin ein freigegebenes Forschungsprofil. Berichte sind lokal verifizierte Übungen und keine offiziellen Wettbewerbswertungen.

## Fehler und Lebenszyklus

HTTP-Fehler werden wie in der Referenz als `ValueError` mit der JSON-Fehlermeldung des Servers weitergegeben. Operationen ohne angelegte Sitzung melden `RuntimeError`; unbekannte oder noch nicht unterstützte Befehle in `call` melden `KeyError`. Nicht endliche JSON-Zahlen werden vor dem Senden abgewiesen. Netzwerk- und Timeoutfehler werden nicht automatisch durch Wiederholung der Spieloperation kaschiert.

Das optionale `timeout` wird je HTTP-Anfrage verwendet; Standard sind wie bisher 180 Sekunden. Bei fehlgeschlagenem Schließen bleibt die Sitzungs-ID erhalten. Nach serverseitigem Berechtigungsentzug kann deshalb auch ein Kontextabschluss einen Serverfehler melden; das SDK erklärt eine fehlgeschlagene Freigabe nicht als erfolgreich. Der Client ist synchron und hält jeweils eine Sitzungs-ID; parallele unabhängige Agenten verwenden eigene Instanzen.

## Pflege und Prüfung

- Pflegequellen: `python/aigcf/challenge.py`, Paket- und Kompatibilitätsmodule sowie `python/pyproject.toml`.
- Erzeugt: `python/aigcf/commands.py` aus dem gemeinsamen Operationsregister; `python/aigcf/_version.py` aus `RELEASES.json` und der Protokollversion. Beide werden öffentlich mitgeliefert, aber niemals unabhängig bearbeitet.
- `npm run check` erkennt veraltete erzeugte Python-Dateien. `npm run build` aktualisiert sie. Die Befehlstabelle enthält die zwölf Basisoperationen sowie die optionale Operation `timing` und keine vorgetäuschten Heatmap-/Ranglistenbefehle.
- `npm run test:python` startet einen eigenen Loopback-Dienst, führt sieben Python-Prüffälle aus und prüft zusätzlich gemeinsame Sitzungen mit WebSocket und MCP. Der Dienst und alle Sitzungen werden danach geschlossen.
- `npm test` führt die Python-Integration mit aus. Dafür muss `python` unter Windows bzw. `python3` unter anderen Systemen erreichbar sein; alternativ `AIGCF_PYTHON` auf die Interpreterdatei setzen. Ein fehlender Interpreter wird als Voraussetzung gemeldet, nicht als bestandener oder still übersprungener Test behandelt.
- Für Prüfung eines bereits installierten SDKs kann `AIGCF_PYTHON_SDK_ROOT` auf dessen Paketverzeichnis gesetzt werden. Standard ist die lokale Quelle `python/`.
- `npm run test:reference` prüft mit `AIGCF_REFERENCE_ROOT` zusätzlich den ursprünglichen Python-Client gegen AIGCF und den AIGCF-Client gegen den Originaldienst. Mit `AIGCF_BOLO_ROOT` wird der neue Client auch mit dem unveränderten echten Bolo-Adapter geprüft.

Herkunft und SHA-256 des übernommenen Python-Clients und seiner ursprünglichen Befehlstabelle stehen in `dev/migration-source.json`. Build-Artefakte, Python-Caches und lokale Installationen gehören nicht in die öffentliche Dateifreigabe. Die deutschen Pflegequellen beschreiben den Entwicklungsstand; übersetzte Vergleichsstände werden erst im vorgesehenen Übersetzungs-/Veröffentlichungsschritt fortgeschrieben.
