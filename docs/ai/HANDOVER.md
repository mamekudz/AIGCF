# Aktuelle Übergabe

Stand 18.12.2026: **AIGCF 0.28.0 – sichtbares Unreal-Editor-Spiel und verpacktes Windows-Spiel abgenommen.** Das Release-Datum ist `2026-12-17 18:52`, eine Minute nach 0.27.0, weil ein eigener Veröffentlichungszeitpunkt fehlt. Einträge ohne Datum sind unzulässig. Aufgabenbranch `codex/natural-bots-community`. Dieser Auftrag umfasst keine Git-Veröffentlichung, keine NAS-Sicherung und keinen Store- oder Server-Upload.

## Einstieg

[Englischer Schnellstart](../../unreal/AIGCF/README.md) und [deutsche Fachquelle](../../dev/docs/unreal.de-DE.src.md). `npm run example:unreal` öffnet die sichtbare Beispielmap. `npm run test:unreal-visual` und `npm run test:unreal-player` prüfen Editor-Spiel und Windows-Build. `npm run test:unreal` bleibt die kopflose Vertragsprüfung. `AIGCF_UNREAL` auf das UE-5.8-Stammverzeichnis und `AIGCF_PYTHON` auf den absoluten Interpreterpfad setzen.

## Abnahme dieses Stands

- UE 5.8.4, Windows x64, MSVC 14.44, Python 3.12. `npm run test:unreal-visual`: Editor im Spielmodus, zwei Episoden mit `dev/pilots/grid/bot.py`, Ziel `[4,4]`, gerendertes Bild mit cyanem Agenten auf grünem Zielfeld. Plattform `WindowsEditor`. Nachweis `.local/unreal-evidence/editor`.
- `npm run test:unreal-player`: `RunUAT BuildCookRun` für `AIGCFGrid`, Development, Win64. Die Programmdatei `.local/unreal-player/Windows/AIGCFGrid.exe` wiederholte zwei Episoden und das Bild. Plattform `Windows`. Nachweis `.local/unreal-evidence/player`. Beide Journalpaare unabhängig rekonstruiert. Profil, Aktionen, Beobachtung und Ergebnis entsprechen dem bekannten Rasterfall; die Plattformangabe macht Editor- und Spieljournal nicht bytegleich.
- `npm run test:unreal` danach erneut: Commandlets ohne Fehler oder Warnungen, Blueprint, Vektoren, Reset, negative Gegenstellen und Weltwechsel bestanden. Erwartete Sitzungsfehler werden angezeigt, aber nicht als Commandlet-Fehler gewertet.
- `npm ci --offline` aus dem lokalen npm-Cache, `npm run build`, `npm test` und `npm run tasks` sequenziell erfolgreich. 139 bestanden, 0 fehlgeschlagen, ein externer Installationstest ohne `AIGCF_TESTER_SET` übersprungen. `docs:diff` ausgeführt. Vergleichsbasis `dev/docs/unreal.de-DE.md` fehlt; keine Übersetzung angelegt. i18x: en-US vollständig, 125 deutsche und je 261 weitere Einträge fehlen, 138 Quellphrasen seit dem Stand hinzugefügt.

## Grenzen und nächste Schritte

PIE-Mehrfensterbetrieb, Live-Modus, macOS, Linux, HTTPS, natives Unity-IL2CPP und Remote bleiben offen. Das verpackte Spiel, Shader und Bilder bleiben unter `.local` und gehören nicht in den öffentlichen Export. Allgemeine Tests nicht parallel zur Enginegenerierung starten.

## Erhaltener Vorgängerstand

Historisch 0.27.0: kopflose Unreal-Abnahme mit NullRHI, zwei bytegleichen Journalen und fachlichem Vergleich zu den Unity-Web-Nachweisen von 0.26.0. Keine erneute Unity-Web-Abnahme für 0.28.0. T2.4 und T4 bleiben die nächsten Plattformaufgaben.
