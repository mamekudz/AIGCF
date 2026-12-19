# Aktuelle Übergabe

Stand 19.12.2026: **AIGCF 0.35.0 – Unity-Web in Playwright Firefox, einschließlich HTTPS.** Release-Datum `2026-12-19 09:52`. Aufgabenbranch `codex/foreign-https`. Enthält 0.34.0 LAN-HTTPS-Seite zu Loopback-WSS. macOS bleibt offen. Kein Commit/Push in diesem Auftrag.

## Einstieg

Firefox braucht `npx playwright install firefox` in `AIGCF_REFERENCE_ROOT`, aktuellen `npm run unity:build-web`, `AIGCF_PYTHON`. Läufe: `test:unity-web-firefox`, `test:unity-web-firefox-https`, `test:unity-web-firefox-https-foreign`. Edge-Pendants bleiben `test:unity-web`, `test:unity-web-https`, `test:unity-web-https-foreign`. Nachweise unter `.local/unity-web-firefox*-evidence`.

## Abnahme dieses Stands

- Playwright Firefox 153: HTTP, Loopback-HTTPS/WSS und LAN-HTTPS-Seite zu Loopback-WSS; je zwei Läufe, Ziel `[4,4]`, unabhängige Replays.
- Edge 159: dieselben drei Wege zuvor bzw. als Regression nach dem 0.35.0-Build.
- `npm test`: 142 bestanden, 0 fehlgeschlagen, 1 übersprungen. i18x: en-US vollständig, 134 deutsche und je 270 weitere Einträge fehlen, 147 Quellphrasen seit dem Stand hinzugefügt. Keine Übersetzung angelegt.

## Grenzen und nächste Schritte

Desktop-Firefox, Safari, öffentliche CA/CDN, Remote, macOS, Linux-Paket, Signierung, CI und offizielle Replaydienste bleiben offen. Remote und allgemeine Replaydienste brauchen zuerst einen festgelegten Vertrag.

## Erhaltener Vorgängerstand

0.34.0: LAN-HTTPS-Seite zu Loopback-WSS. 0.33.0: Live-Modus. 0.32.0: natives Windows-IL2CPP.
