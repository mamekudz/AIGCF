# Aktuelle Übergabe

Stand 19.12.2026: **AIGCF 0.33.0 – Live-Modus (Engine-Uhr) für Raster in Unity und Unreal.** Release-Datum `2026-12-19 01:05`. Aufgabenbranch `codex/unity-https-il2cpp` (vor Publish auf `main` zusammenführen). Enthält 0.32.0 IL2CPP und 0.31.0 HTTPS. macOS bleibt offen. Git-Publish und NAS-Sicherung sind in diesem Auftrag ausdrücklich freigegeben.

## Einstieg

Live-Freigabe: `GridLiveGrant` / `mode: live`, Zeitautorität `engine`. Unity: `npm run test:unity-live` mit `AIGCF_UNITY` und `AIGCF_PYTHON`. Unreal: `npm run test:unreal-live` mit `AIGCF_UNREAL` (Engine-Wurzel) und `AIGCF_PYTHON`. Nachweise: `.local/unity-evidence/live-player`, `.local/unreal-evidence/live`.

## Abnahme dieses Stands

- Profil `grid-navigation/1` bietet `steps` und `live`. Kopplung erlaubt im Live-Modus monotone, nicht zwingend aufeinanderfolgende Ticks.
- Unity-Mono-Player: zwei Live-Läufe, Ziel `[4,4]`, `mode/timeAuthority` in Journal und `acceptance.json`. Verspätete Antworten werden nicht angewandt; optional neutrales `stay`.
- Unreal-Editor-Spiel: dieselbe Live-Freigabe, kurze Engine-Frist, neutrales `stay` bei Fristablauf, späte Antworten verworfen.
- `npm test`: 141 bestanden, 0 fehlgeschlagen, 1 übersprungen. `test:unity-live` und `test:unreal-live` zusätzlich bestanden. i18x: en-US vollständig, 132 deutsche und je 268 weitere Einträge fehlen, 145 Quellphrasen seit dem Stand hinzugefügt. Keine Übersetzung angelegt.

## Grenzen und nächste Schritte

Live ist Steuerbarkeits-/Fristnachweis, kein Latenzbenchmark und kein Versprechen identischer Tickfolgen. macOS, fremd gehostetes HTTPS, Remote, Linux-Paket, Signierung und CI bleiben offen.

## Erhaltener Vorgängerstand

0.32.0: natives Windows-IL2CPP. 0.31.0: lokales Unity-Web HTTPS/WSS. 0.30.0: Unreal-PIE.
