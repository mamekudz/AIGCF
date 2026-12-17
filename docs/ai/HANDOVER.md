# Aktuelle Übergabe

Stand: 17.12.2026. Branch und Arbeitsbaum beim Einstieg neu prüfen.

## Aktueller Stand

- Veröffentlichungsauftrag vom 17.12.2026: 0.17.2 über git:publish auf main veröffentlichen und anschließend backup:nas ausführen. Ausgangscommit 82906af; Aufgabenbranch und main lagen vor Übernahme auf demselben Commit. NAS-Änderungen an AGENTS.md und dev/tools/maintenance.mjs sind enthalten. Taskausgabe und Remote-Abgleich belegen den Abschluss.
- Framework/Dienst 0.17.2 ist zur Veröffentlichung datiert. Chrome bleibt 0.2.4, Protokoll 0.2.0. Store 0.2.4 am 17.12.2026 erneut über die sichtbare, neu geladene Chrome-Oberfläche geprüft: Überprüfung ausstehend, noch nicht veröffentlicht.
- Fünf gemeldete Fehler lokal bestätigt und korrigiert: Bereinigungsfehler blockieren nicht mehr alle Aufträge; atTick nutzt valide Adapter-Neutraleingaben; fehlende landscape-/variant-Zeichenketten werden früh mit invalid_profile abgewiesen; ws 8.23.3 fixiert; optionaler Pilot ohne Pfade überspringt sauber.
- Kern-Regressionen decken synchrone/asynchrone Bereinigungsfehler, fehlgeschlagenes interrupt, Wartebarriere, erneute erlaubte Aufträge, neutrale Einzel-Tick-Aktionen, Replay, Eingabeprüfung vor Fortschritt, Terminalzustand während Wartezeit und Profilprüfung vor Treiberöffnung ab. Weitere Wünsche aus privaten Rückmeldungen sind nicht umgesetzt.

## Prüfungen

npm ci, Build, Taskliste, npm audit (null Befunde) und git diff --check erfolgreich. Vollständige AIGCF-Suite mit AIGCF_REFERENCE_ROOT und AIGCF_BOLO_ROOT: 83 Tests erfolgreich ohne Auslassungen (einschließlich aller 13 Kerntests und des Terminal-Wartefalls). Acht Referenztests einschließlich neuer atTick-Fälle in beiden Spielen bestanden. Echter Bolo-Browserpilot bestanden; ohne Referenzpfade und bei jeweils nur einem Pfad wird explizit übersprungen.

Im Bolo-Projekt 13 Tests aus test.mjs, report.test.mjs und browser-ai.test.mjs erfolgreich: Regeln/Modell, Start/Pause/manuelle Übernahme, Tastatur, Eingabelatenz, REST/MCP, Python und Replay. Optionale Gymnasium-Umgebungsprüfung mangels Installation nicht ausgeführt. Im Oxyd-Projekt 13 Tests aus practice-report.test.mjs, timing.test.mjs, solo-clock.test.mjs und mcp.test.mjs erfolgreich, einschließlich echter Spiel-/Replayabläufe. Keine komplette Abnahme aller Landschaften, keine Live-Veröffentlichung und kein Test des privaten externen Verbraucheradapters. Lokale Spielpakete sind bereits über Junctions mit AIGCF verbunden; Spielquellen nicht bearbeitet. Portable Veröffentlichungsartefakte der Spielprojekte wurden nicht erneuert.

Lokale ausführliche Protokolle unter .local/joxjo-*. Der bestehende Übersetzungsrückstand beträgt nun 98 deutsche und je 235 Einträge in den übrigen Zielsprachen; die zwei neuen Release-Notizen wurden noch nicht übersetzt. Dokumentationspflegequellen aktualisiert, keine Übersetzungsvergleichsstände vorgezogen.

## NAS und private Daten

backup:nas kopiert jetzt auch .local samt Trainingsdaten, Modellen und Konfigurationen; .local/backup-verification bleibt ausgeschlossen. Vorherige Sicherungsabnahme: 14.716 Dateien tatsächlich zurückkopiert und per SHA-256 geprüft, davon 670 Trainingsdateien. Die anschließende NAS-Aktualisierung ist Teil des aktuellen Veröffentlichungsauftrags. Private Konzepte/Verbraucherberichte bleiben unter dev/docs/internal, lokale Daten unter .local; nichts davon veröffentlichen.

## Nächste Schritte

Nach Veröffentlichung Verbraucher-Gegenprüfung ermöglichen. Storestatus und bekannte Modell-/Chrome-Grenzen gemäß KNOWN_ISSUES.md separat weiterverfolgen. Der externe Verbraucherbericht bleibt privat; für weitere Kompatibilitätsarbeit berechtigt lesen.
