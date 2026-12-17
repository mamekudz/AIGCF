# Aktuelle Übergabe

Stand 17.12.2026: **AIGCF 0.27.0 – erste Unreal-Integration unter Windows x64 mit NullRHI abgenommen.** Gemeinsamer Quellstand 0.22–0.27 auf Basis `f54ed31`. Aufgabenbranch `codex/natural-bots-community`; Git-Veröffentlichung ausschließlich über `main`. Für diesen Stand wurden Git-Commit/Push und private NAS-Sicherung ausdrücklich beauftragt; keine dauerhafte Freigabe, kein Store-/Server- oder privater Git-Upload.

## Einstieg

[Englischer Schnellstart](../../unreal/AIGCF/README.md) und [deutsche Fachquelle](../../dev/docs/unreal.de-DE.src.md). `unreal/AIGCF` ist die Pflegequelle, `.local/unreal-grid` das markierte, neu erzeugbare Beispielprojekt. `npm run unreal:build` erstellt Editor, Blueprint und Map, `npm run test:unreal` führt die vollständige Engineprüfung aus. `AIGCF_UNREAL` auf das UE-5.8-Stammverzeichnis und `AIGCF_PYTHON` auf den absoluten Interpreterpfad setzen. Für das sichtbare Editor-Spiel `npm run example:unreal` verwenden.

## Abnahme dieses Stands

- `npm run test:unreal`: UE 5.8.4, VS 2022/MSVC 14.44, Python 3.12. C++-Neubau und zwei Commandlets ohne Fehler oder Warnungen. Blueprint und Map im ersten Prozess erzeugt, im zweiten neu geladen. Kompilierter `RequestBotStep` steuerte zweimal acht Schritte mit `dev/pilots/grid/bot.py` über `dev/tools/grid-host.mjs`, bestätigter Reset, Ziel `[4,4]`. Gemeinsame Vektoren einschließlich Rand und Limit bestanden.
- Zehn negative Gegenstellen, verbrauchtes Ticket, unzulässige URL, parallele Aufträge, bereits eingetroffene Python-Antwort nach Stop, GameInstance-Isolation, Weltwechsel und Shutdown geprüft. Ursachen und Korrekturen in [Lessons Learned](LESSONS_LEARNED.md).
- `dev/tools/unreal-replay.mjs` rekonstruierte beide bytegleichen Journale unabhängig. Nachweis `.local/unreal-grid/Saved/AIGCF/verification.json`; Protokolle `.local/unreal-generate.log` und `.local/unreal-engine.log`. Vergleich mit beiden vorhandenen Unity-Web-Journalen: identischer Bot-Hash, Profil, Aktionsfolge, Endbeobachtung und Ergebnisse. Diagnoseformat, kein offizielles Replay 0.2.0.
- `npm ci` offline aus lokalem Standardcache, `npm run build`, `npm test` und `npm run tasks` sequenziell erfolgreich. Python-Version generiert. 139 bestanden, 0 fehlgeschlagen, externer Installationstest ohne `AIGCF_TESTER_SET` übersprungen. Einschließlich Export-/npm-Paketgrenze und portabler Unreal-Tests. `docs:diff` ausgeführt; keine Übersetzungsstände fortgeschrieben. i18x: en-US vollständig, 124 deutsche und je 260 weitere Einträge fehlen. Kein Online-Audit.

## Grenzen und nächste Schritte

T5: sichtbare Map, PIE-Mehrfensterbetrieb und verpacktes Spiel separat prüfen. Keine grafische Unreal-Abnahme, kein Live-Modus, keine macOS-/Linux-/Remote-Abnahme. Allgemeine Tests wegen Dateibaumprüfung nicht parallel zu Enginegenerierung oder NAS-Kopie starten. Keine lokalen Binärdateien oder Rohbelege in den öffentlichen Export übernehmen.

## Erhaltener Vorgängerstand

Historisch 0.26.0: Unity 2022.3.13f1 aus dem Hub-Ordner mit Suffix `-x86_64`, lokaler HTTP-WebGL-/IL2CPP-Lauf in Edge und native Editorprüfungen bestanden. Keine erneute Unity-Engine- oder Web-Abnahme für 0.27.0. Vor neuem Weblauf den Fingerabdruck mit `npm run unity:build-web` erneuern. T2.4 und T4: Plattformmatrix, HTTPS und natives IL2CPP offen.

Oxyd 1.24.1 lokal mit 28/28 Solobots und 84 Replays; zwei bekannte Strategie-Testfehler dort. Bolo-Testerpaket 0.20.0 eingefroren, Chrome 0.2.4 unverändert. Touch-Hardwarekalibrierung offen. Private Kommunikation und Aufträge ausschließlich dev/docs/internal/. Historische Veröffentlichungsfreigaben gelten nicht für diesen Auftrag.
