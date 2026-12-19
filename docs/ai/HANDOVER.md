# Aktuelle Übergabe

Stand 19.12.2026: **AIGCF 0.35.1 – macOS-/WebKit-Befunde lokal korrigiert.** Release-Datum `2026-12-19 12:51`. Grundlage 0.35.0 auf `main` (`cfe2c80`). Veröffentlichung von 0.35.1 auf `main` ist beauftragt.

## Einstieg

Externer Bericht zu 0.35.0: [stone-cube#134](https://github.com/goodgear25/stone-cube/issues/134), macOS 27.2.1 ARM64, Node 25.9, Playwright 1.62.1. Raster über Chromium und WebKit einschließlich LAN-HTTPS→Loopback-WSS gemeldet; Bolo-Pfad fehlte. Fünf Befunde in 0.35.1 behoben. Nachtest braucht den veröffentlichten Commit.

## Abnahme dieses Stands

Lokal unter Windows x64, Node 22.19.0, Python 3.12.10: Zertifikatsneuerzeugung über WSL, gezielte Gegenproben und `npm test` mit 143 bestanden, 0 fehlgeschlagen, 1 übersprungen. Der neue Fall prüft Loopback-`ws:`/`wss:`. macOS selbst hier nicht erneut ausgeführt. i18x: en-US vollständig, 139 deutsche und je 275 weitere Einträge fehlen, 152 Quellphrasen seit dem Stand hinzugefügt. Keine Übersetzung angelegt.

## Grenzen und nächste Schritte

T2.4 bleibt offen, bis der Bolo-Prozesslauf und eine eigene oder bestätigte macOS-Wiederholung vorliegen. Echtes Safari, Desktop-Firefox, öffentliche CA/CDN, Remote, Linux-Paket, Signierung, CI und offizielle Replaydienste bleiben offen.

## Erhaltener Vorgängerstand

0.35.0: Unity-Web in Playwright Firefox. 0.34.0: LAN-HTTPS-Seite zu Loopback-WSS. 0.33.0: Live-Modus.
