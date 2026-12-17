# Aktuelle Übergabe

Stand 17.12.2026, Veröffentlichungs- und NAS-Auftrag ausdrücklich autorisiert. AIGCF **0.21.0**, Oxyd **1.24.0**. AIGCF-Arbeitsstand von codex/platform-integration-concept auf main übernommen (gleicher Ausgangscommit 7d2c2ac, keine verworfenen Änderungen). Veröffentlichung ausschließlich über bestehende Tasks; Ergebnisnachweise lokal unter .local/input-v2-*.log. Private Verbraucherquellen und Spielquellen bleiben außerhalb des öffentlichen AIGCF-Exports.

## Umsetzung

[Eingabeprofile](../../dev/docs/input-profiles.de-DE.src.md): Oxyd-Profil 2 setzt den bisherigen strongly_limited exakt als natural: 498,4 Einheiten/s, 2492 Einheiten/s², 168 ms; Tastenzeiten ebenfalls übernommen. Andere Presets relativ dazu neu skaliert. Gemeinsame AIGCF-Faktoren unverändert. Vektorgrenzen und Touch-Primitiven weiter aktiv; aggregierte Finger-/Gestenregeln bleiben Adapteraufgabe.

Oxyd hält Profil 1 samt gepinnter Prüflaufzeit und validierten Enginekennungen vor. Neun unveränderte ursprüngliche Vergleichsreplays nachgerechnet, drei dauerhafte Fixtures und Zweispielerbindung geprüft, Manipulationen abgelehnt. Neue Sitzungen verwenden Profil 2; native angewandte Replays werden nicht doppelt gefiltert. Herkunftshashes der zwei bewusst erweiterten Oxyd-Fassaden (core/multiplayer) in dev/migration-source.json nach Code- und Verhaltenstest aktualisiert; historische Extraktionshashes erhalten.

Alter Sichtvergleich bleibt eingefroren; neuer Vergleich in Oxyd .local/input-comparison-v2/. Niedrigere Kraft/mehr Verzögerung verändert die Spielbarkeit bestehender Strategien: vier frühere Bot-Siege und die Abschlussfixture bleiben Regressionen unter Profil 1. Keine Erfolgsbehauptung für dieselben Bots mit Profil 2. Nächster fachlicher Schritt: Strategien anhand des neuen Standards auswerten, ohne heimliche Kraft- oder Physikänderung.

## Prüfungen und Veröffentlichungsvoraussetzungen

- npm ci: Audit ohne Befunde; npm test: 106 bestanden, keine Auslassungen (.local/input-v2-full-tests.log), Build/Export enthalten. Tasks erfolgreich. Referenzprüfung nach gezielter Aktualisierung der überprüften Fassadenhashes erneut ausgeführt (.local/input-v2-reference-final.log).
- Oxyd: voller Spieltest, 54 API-Tests, acht Archiv-/Timingtests und zwölf abschließende Profil-/Dualtests bestanden. Alte und neue Vergleichsreplays jeweils neunmal verifiziert, Viewer geprüft. Details dort in docs/ai/INPUT_PROFILES.md und HANDOVER.md.
- Oxyd-Hostlock an installiertes AIGCF 0.21.0 angepasst; direkte ws-Abhängigkeit auf 8.23.3, Audit null Befunde. Isolierter Deployment-Pakettest erfolgreich. Öffentliche Vertragsänderungen (optionales inputProfile/control) geprüft, öffentliche PDF-/Markdown-Ausgaben erneuert.
- AIGCF-Serververöffentlichung ist lokal nicht konfiguriert; GitHub ist der bestehende Veröffentlichungsweg. Oxyd besitzt GitHub-Pages- und Hetzner-Tasks. Keine Store-Veröffentlichung dieser Aufgabe.
- Übersetzungen: 116 deutsche und je 252 weitere Katalogeinträge offen; en-US vollständig. Neue deutsche Eingabeprofil-Fachquelle noch nicht übersetzt. Kein vollständiger Übersetzungsstand behauptet.

Veröffentlichungs-/NAS-Ergebnisse werden nach den tatsächlichen Tasks ergänzt. Vorherige lokale Prüfungen ersetzen weder Remote-HTTPS-Kontrolle noch Backup-Nachweis. Private Issues nur gelesen; keine Kommentare oder Statusänderungen.

## Erhaltene Tester- und Planungsarbeit

Community-/Integrationsplanung, englischer Bolo-Schnellstart, getrennte Installer und externe Checkliste samt Rückmeldevorlage bleiben erhalten. Eingefrorener Testersatz **0.20.0 / 730f77a6901e4ee0** unverändert; Pfade und Hashnachweise in `.local/tester-final-set.txt`, `.local/tester-final-check.json`, `.local/tester-first-installation-companion.txt`. Nicht mit 0.21.0-Einzeldateien mischen. Bei neuem Paketsatz zuerst Anleitung und Checkliste aktualisieren. Kein externer Tester kontaktiert, keine unabhängige Erstabnahme. Chrome 0.2.4 unverändert; keine neue Store-, Native-, Server- oder NAS-Abnahme.

## Erhaltene NAS-Arbeit des vorherigen Auftrags


Der bestehende `backup:nas` sichert `.local` bereits mit. Ergänzt wurde die ausdrückliche Vorprüfung des privaten Checkouts: innerhalb des Kopierumfangs, eigene Git-Historie ohne externe Abhängigkeiten/Junctions, `git fsck --full` erfolgreich. `backup:check` verwendet dieselbe Prüfung. Keine privaten Veröffentlichungen oder Änderungen an Remotes. Details: [Privatablauf](../../dev/docs/private-concepts.de-DE.src.md). Vorhandene Änderungen des Bolo-Auftrags erhalten.

Geprüft: drei neue isolierte NAS-Tests einschließlich echter Robocopy-Sicherung und Wiederherstellung von zwei Revisionen, Git-Konfiguration und nicht eingecheckter Datei; bestehender Test für fehlende NAS-Konfiguration; `git diff --check`; realer `backup:check` erfolgreich ohne Kopieren. Anschließend realer `backup:nas` erfolgreich: 16.560 Dateien geprüft, 1.768 kopiert, keine Fehler. Alle 45 Dateien der privaten Arbeitskopie auf dem NAS per SHA-256 mit der Quelle verglichen; dort `git fsck --full` und Abgleich von `private-git.json`/`backup.json` erfolgreich. NAS-Eigentümerabweichung ausschließlich für diesen Git-Prüfaufruf mit pfadgenauer `safe.directory`-Option behandelt; keine globale Git-Konfiguration geändert. Protokolle lokal unter `.local/backup-verification/nas-*.log`.
