# Unreal: Rasteraufgabe mit C++ und Blueprints

Stand 0.33.0. Das [Quellplugin](../../unreal/AIGCF/README.md) bindet dieselbe Aufgabe `grid-navigation/1` wie [Unity](unity.de-DE.src.md) an den vorhandenen [Loopback-Host](browser-coupling.de-DE.src.md). Die Engine verwaltet die Welt, der Host startet den unveränderten [Python-Bot](../pilots/grid/bot.py). Kein Browser und keine Python-Installation innerhalb von Unreal erforderlich. Live-Modus mit Engine-Uhr ist ab 0.33.0 lokal abgenommen (`npm run test:unreal-live`).

## Start unter Windows x64

Voraussetzungen: Unreal Engine 5.8 mit UnrealBuildTool und Win64-Editor, Visual Studio 2022 mit C++-Werkzeugen und Windows-SDK, Node.js ab 22, Git und Python ab 3.10. Im AIGCF-Stamm in PowerShell ausführen; Pfade bei Bedarf anpassen:

```powershell
$env:AIGCF_UNREAL = 'C:\Program Files\Epic Games\UE_5.8'
$env:AIGCF_PYTHON = python -c "import sys; print(sys.executable)"
npm ci
npm run build
npm run test:unreal
```

`AIGCF_UNREAL` ist das Verzeichnis oberhalb von `Engine`, `AIGCF_PYTHON` der absolute Interpreterpfad. Die Werkzeuge schreiben nur in das markierte Beispielprojekt `.local/unreal-grid` und in lokale Protokolle bzw. Engine-Caches. Vor einem Neubau den Editor für dieses Projekt schließen. Generierte Projektquellen, Plugin-Kopie, `Content/AIGCF/BP_Grid.uasset` und `Grid.umap` werden neu erstellt; eigene Änderungen dort vorher separat sichern. Bei einer Sperre zuerst den zugehörigen Prozess prüfen.

- `npm run unreal:build` baut `AIGCFGridEditor` (Development, Win64), kompiliert den Blueprint und speichert ihn mit der Map. Dafür wird noch kein Bot benötigt.
- `npm run example:unreal` baut und startet die Map als Editor-Spiel (`-game`). Die Kamera blickt auf das Raster; Cyan markiert den Agenten, Grün das Ziel. Die Kopplung beginnt erst, wenn die Spielschleife läuft. Das Fenster schließen, um den Lauf zu beenden. Für eine neue Freigabe den Befehl erneut starten.
- `npm run test:unreal-visual` lässt dasselbe Editor-Spiel zwei Episoden laufen, speichert ein gerendertes Bild und beide Journale und prüft sie unabhängig. `npm run unreal:build-player` erzeugt das Windows-Spiel unter `.local/unreal-player`. `npm run test:unreal-player` baut es und wiederholt die sichtbare Prüfung mit der eigenständigen Programmdatei. `npm run test:unreal-pie` startet den Editor, öffnet zwei PIE-Fenster unter einem Prozess und prüft getrennte GameInstance-Sitzungen mit eigenen Tickets. `npm run test:unreal-live` verbindet mit `mode: live`, wendet bei Fristablauf neutrales `stay` an und prüft unabhängig verifizierte Journale.
- Zum Untersuchen `.local/unreal-grid/AIGCFGrid.uproject` öffnen. Im Inhaltsbrowser `AIGCF/BP_Grid` → `RequestBotStep` zeigt den kompilierten Aufruf von `Step` auf `Session`. Ein direkt geöffneter Editor besitzt kein Ticket. Keine Zugangsdaten im Blueprint speichern.

## Vertrag und Lebenszyklus

`FAIGCFGrid` beginnt auf `[0,0]`, Ziel `[4,4]`, Feld `[5,5]`, x nach rechts und y nach unten. Schritte bewegen um eine Zelle oder halten an; Randaktionen zählen, verlassen das Feld aber nicht. Das Ziel oder 40 Aktionen beenden die Episode. Viermal `right`, dann viermal `down` ergibt `success=true`, `steps=8`. Keine Physik, kein Seed. Im Live-Modus ist die Engine die Zeitautorität; `StepInterval` steuert nur die Anzeigetaktung, keine zweite Simulationsuhr.

`UAIGCFGridComponent.GetSession` liefert das `UAIGCFGridSubsystem` der jeweiligen GameInstance. Auf dem Game Thread `Connect` mit lokaler URL und Einmalticket aufrufen. Der Rückgabewert bestätigt den Start, nicht die Kopplung. Über `OnChanged`/`GetState` auf `ready` warten. Nur dann `Step` oder `ResetEpisode` anfordern. Während `waiting` oder `resetting` ist kein zweiter Auftrag erlaubt. Erst die Bestätigung mit neuer Episode setzt Welt und Journal zurück. Vor Reset `ExportReplay` aufrufen; die Funktion liefert nach lokaler Rekonstruktion JSON im Speicher. `Disconnect` beendet die Verbindung. Keine automatische Wiederholung. `EndPlay`, Weltbereinigung und Subsystem-Abbau beenden die jeweilige Sitzung.

`dev/tools/grid-host.mjs` verwendet `ProcessAgent` und `aigcf-browser/1` wie Unity. Die native Origin ist kein Identitätsbeleg. Die Freigabe gilt für die genaue Loopback-Origin, das Profil und ein einmal verwendbares Ticket; der Starter übergibt URL und Ticket per Kindprozessumgebung. Keine frei wählbaren Programme oder Dateipfade im Protokoll. Exakter Profilvergleich, leere Optionen, Host-Schritte, eine ausstehende Anfrage, 10 Sekunden Frist, 65536 Byte für Textnachrichten. Falsche Typen, unbekannte Felder, doppelte Schlüssel, unpassende Episoden, IDs oder Ticks und Binärnachrichten führen zum Fehlerzustand. Netzwerkantworten werden erst im Game Thread und nur für die aktuelle Verbindungsgeneration angewendet.

## Prüfungen und Nachweise

`npm run test:challenge` prüft die portablen Paket- und Manipulationsfälle ohne Unreal. `npm run test:unreal` baut zusätzlich das Plugin und erzeugt die Assets im ersten Commandlet. Ein zweiter Prozess lädt die gespeicherte Map samt Blueprint und Kamera, erzeugt einen Actor dieser Klasse in einer Testwelt und ruft den kompilierten Graphen pro Schritt auf. Er prüft die gemeinsamen Vektoren, zwei Python-Episoden mit bestätigtem Reset, konkurrierende Aufrufe, Abbruch mit bereits eingetroffener Antwort, Ticketwiederverwendung, fehlerhafte Gegenstellen, zwei GameInstances und einen Weltwechsel. Beide Prozesse verwenden NullRHI. Das ist kein Nachweis für mehrere PIE-Fenster.

`npm run test:unreal-visual` und `npm run test:unreal-player` starten dagegen ein sichtbares Fenster, warten auf zwei abgeschlossene Episoden und prüfen das gespeicherte Bild auf das grüne Ziel und den cyanen Agenten. Der Editorlauf schreibt die Plattform `WindowsEditor`, das verpackte Spiel `Windows`. Profil, Aktionen, Beobachtung und Ergebnis bleiben vergleichbar; die Journale sind wegen der Plattformangabe nicht bytegleich. Belege liegen unter `.local/unreal-evidence/editor` und `.local/unreal-evidence/player`. Das verpackte Spiel und seine Shader gehören nicht zum öffentlichen Export.

Lokale Belege: `.local/unreal-generate.log`, `.local/unreal-engine.log` sowie `Saved/AIGCF/` im Beispielprojekt. `engine-tests.json` dokumentiert die Engineprüfung. Erst nach erfolgreicher Rekonstruktion beider Läufe mit `GridReference` sowie Vergleich mit der gemeinsamen Aktionsfolge entsteht der vollständige Bericht `verification.json` mit SHA-256 für Bot und Journale. Einzeln erneut prüfen:

```powershell
npm run replay:unreal -- .local/unreal-grid/Saved/AIGCF/run-1.json
npm run replay:unreal -- .local/unreal-grid/Saved/AIGCF/run-2.json
```

`aigcf-unreal-grid-diagnostic/1` enthält Engine, Plattform, Profil, Aktionen, Endbeobachtung und beide Ergebnisse. Die Prüfung bestätigt Konsistenz, keine Herkunft oder kryptografische Echtheit. Kein offizielles Challenge-Replay: Die Vektorbeobachtung und das seedlose Profil ändern den Vertrag 0.2.0 nicht. Engine-Metadaten unterscheiden sich von Unity; verglichen werden Profil, Aktionen, Beobachtung und Ergebnis.

`examples/grid.mjs` bleibt die Pflegequelle. Der Build übernimmt JSON und Rechtehinweise bytegleich ins Plugin. Die öffentliche Freigabeliste enthält Pluginquellen und Generator, keine erzeugten Unreal-Assets, Binärdateien oder Rohbelege. Das npm-Laufzeitpaket enthält kein Enginepaket. Weitere Engineversionen, macOS, Linux, Remote und offizielle Replaydienste sind nicht abgenommen.

Abnahme am 17.12.2026: UE 5.8.4, Windows x64, MSVC 14.44 und Python 3.12. Beide Commandlets ohne Fehler oder Warnungen. Die zwei bytegleichen Journale erreichten `[4,4]` nach je acht Schritten. Bot-Hash, Profil, Aktionen, Beobachtung und Ergebnisse stimmen mit den gespeicherten Unity-Web-Nachweisen von 0.26.0 überein. Kein neuer Unity-Web-Build.

Abnahme am 18.12.2026: derselbe Editor und dasselbe verpackte Windows-Spiel, jeweils zwei Episoden mit dem unveränderten Python-Bot. Beide gerenderten Bilder zeigen das 5×5-Raster und den cyanen Agenten auf dem grünen Zielfeld. Die Journale wurden unabhängig rekonstruiert.

PIE-Abnahme am 18.12.2026 (0.30.0): `AIGCFPieAccept` startet zwei PIE-Fenster unter einem Prozess (`PlayNumberOfClients=2`, `RunUnderOneProcess`). Jede GameInstance erhält ein eigenes Ticket, löst acht Schritte und exportiert ein Journal unter `.local/unreal-evidence/pie`. Die zweite Sitzung bleibt während der ersten bei null Schritten. Live-Abnahme am 19.12.2026 (0.33.0): `npm run test:unreal-live` mit Engine-Uhr und Nachweis unter `.local/unreal-evidence/live`.
