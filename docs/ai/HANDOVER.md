# Aktuelle Übergabe

Stand 24.12.2026: AIGCF 0.36.0, Veröffentlichung des Situationsvalidators und expliziten lokalen Dateiimports vorbereitet. Basis 0.35.1 (`5f65158`). Veröffentlichung ausschließlich über `git:publish` auf main; npm bleibt durch private=true deaktiviert.

## Funktionsumfang und Grenzen

`ValidateSituation`, `ImportSituationFile`, `SITUATION_FORMAT` und `SITUATION_LIMITS` sind über den Hauptexport bzw. die dokumentierten Unterpfade verfügbar. Pflegequelle: [Situationen](../../dev/docs/situations.de-DE.src.md). Strenges begrenztes JSON, Zielreferenz und Datei-Bytezahl/SHA-256 werden geprüft. Import startet keine Sitzung; replayVerified bleibt false. Bestehende Replay-Verifikation separat ausführen. Replay-Protokoll bleibt 0.2.0; Situationsformat bleibt aigcf-situation/1-draft.1.

HTTPS-Auflösung, Restore, automatische Zielausführung und eine allgemeine Browser-/Transportoperation bleiben offen. [Snapshot-Befund](SNAPSHOT_RESTORE.md) trennt vorhandene Diagnose-/Klonhilfen vom noch fehlenden gemeinsamen Restore-Vertrag. scan/regions verbleiben im Adapter. Keine neue Engine- oder Gesamtspielabnahme.

## Prüfung

Windows, Node 22.19.0: Lockfile-Installation und Build erfolgreich; vollständige Testsuite: 152 Fälle, 144 bestanden, 0 Fehler, 8 externe Referenz-/Browser-/Installationsfälle mangels konfigurierter Quellen übersprungen. Taskauflistung erfolgreich. Gezielte Vorprüfung für Eingabebegrenzungen, Spielprofile und Situationen: 19/19 bestanden. Keine neue Mac-/GPU-/Ballschritt-Abnahme.

Bekannte Übersetzungslücken bleiben sichtbar: de-DE 141, weitere sechs Zielsprachen je 277, en-US 0; keine Übersetzung vorgetäuscht. Öffentliche Freigabeliste enthält Beispiele, Implementierung, Integrationstests und Dokumentation; keine lokalen NAS-Werkzeuge oder privaten Konfigurationen.

## Bestehender Produktstand

Für 0.35.1 liegen inzwischen externe Nachweise mit echtem Safari 27.2/macOS 27.2.1 und Bolo-Prozesslauf vor (stone-cube #134, Kommentare 7867603314 und 7868342586). Nicht hier erneut ausgeführt und nicht automatisch auf 0.36.0 oder andere Apple-Geräte übertragbar. iPhone-Safari, allgemeine Plattform-/Engineabnahme, öffentliche CA/CDN, Remote, Linux-Paket, Signierung, CI und offizielle Replaydienste bleiben gesonderte Aufgaben.
