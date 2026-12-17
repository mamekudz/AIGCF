# Erkenntnisse für weitere Arbeiten

Rekonstruktion am 17.12.2026; historische Ergebnisse aus Git, Fachquellen und beobachtetem Chatkontext. Sie sind keine heute erneut ausgeführten Tests.

| Erfahrung | Ursache / Abhilfe | Regression vermeiden |
| --- | --- | --- |
| Zwei Gulp-Taskbäume | µGulp fand zusätzlich das exportierte gulpfile unter dist/public. Suche auf das Wurzelgulpfile begrenzt. | microgulp.config.json und VS-Code-Suche beachten; Export ist kein zweites Arbeitsprojekt. |
| Dunkles Logo kaum sichtbar | Farb-/Schwarzfassung auf dunklem Dashboard. Weiße SVG-Fassung für µGulp verwendet. | Geometrie in drei SVG-Fassungen identisch halten, AIGCF-Assets nicht in Spiele kopieren. |
| i18x-sync unnötiger Altbestand | Für lokale Extraktion genügt der bestehende µGulp-Parser ohne alte HTTP-Abhängigkeiten des Gesamtpakets. | Vendorkopie samt Herkunft/Hash erhalten; separater Prozess verhindert Überschreiben der µGulp-String-API. Nicht als kompromittierte Runtime darstellen. |
| Native Host nicht gefunden | Windows/MSIX-Pfadvirtualisierung konnte Registrierung und physische Datei auseinanderfallen lassen; 0.16.1 ergänzt physische Pfade und Reparaturprüfung. | Installer/Verify verwenden, tatsächliche Erweiterungs-ID und registrierten Pfad prüfen; kein pauschales Überschreiben fremder Installation. |
| Brücke nach Update oder Reload fehlt | Bereits geöffnete Tabs behalten alte Scripts; 0.17.1/0.2.1 verbessern Reinjektion, 0.2.2 Wiederverbindung nach Reload. | Alten Tab, neue Seite, Update und Reload separat testen. Freigabe wiederherstellen, Bot nicht automatisch starten. |
| Store-ZIP ohne erkanntes Manifest | ZIP enthielt `./manifest.json` statt Manifest direkt im Stamm. | Bestehender CreateNativeArchive packt sortierte Wurzeleinträge und prüft Pfade; Dienstpaket und Erweiterungs-ZIP getrennt halten. |
| Reiner Aktionsfehler täuscht Spielqualität vor | Erstes Netz lernte Beispiele, blieb aber ohne Fortschritt stehen. Weniger Ballverluste bedeuteten nicht besseres Spielen. | Punkte, Verluste, Ballstillstand, Blockierung und Partiedauer gemeinsam messen. |
| Lehrerziel ist kein Rettungsnachweis | Abgefragte Korrekturaktion wurde nicht zwingend ausgeführt; Verlustfenster enthalten Zukunftswissen. | `targetAction` und `appliedAction` trennen, Zukunft nur offline zum Auswählen/Gewichten, begrenzte Gegenproben isoliert prüfen. |
| Fokusprüfung durch Testumgebung beeinflusst | Simulierte Ereignisse und echte UI lieferten andere Befunde als angeschlossene Tabsteuerung. | Native Bedienung ohne aktive Tabautomatisierung als gesonderten Test führen; tatsächlichen Dokumentfokus erfassen. |
| Historische Texte werden scheinbar aktuell | Fachquellen wuchsen um weitere Versionsabschnitte, Einleitungen blieben zurück. | Aktuellen Überblick mit Versionsbelegen ergänzen, ursprüngliche Ergebnisse als historisch markieren. |

Release-Historie darf „In Entwicklung“ nur für nicht veröffentlichte Einträge zeigen. Datum einschließlich Uhrzeit pflegen; rekonstruierte Commitzeit nicht als gesonderten Release-Nachweis darstellen. Framework, Chrome und Protokoll sind unterschiedliche Versionsachsen.

Maßgebliche Details: [Regeln](../../AGENTS.md), [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md), [Training](../../dev/docs/bolo-learning.de-DE.src.md), [offene Probleme](KNOWN_ISSUES.md).

## Adapter-Regressionen, 17.12.2026 – lokal behoben in 0.17.2

Ein abgelehntes Bereinigungs-Promise darf den serialisierten Dispatcher nicht dauerhaft blockieren. Alle Treiber unabhängig aufräumen, das Ende aller Versuche abwarten, Fehler diagnostisch aufbewahren und beim endgültigen Schließen melden. Synchrone Treiberfehler und asynchrone Ablehnungen getrennt testen.

Neutrale Warteaktionen sind Adapterwissen. Weitere Pflichtfelder und Ein-Tick-/Ein-Zeilen-Grenzen müssen auch bei atTick gelten; Eingaben vor dem ersten Warteschritt validieren. Die aufgezeichneten Warteschritte müssen separat nachspielbar sein. Fehlende Replay-Profilbezeichner bereits vor dem Öffnen des Treibers abweisen.

Nachweise: neue Fälle in dev/tests/challenge.test.mjs, Vorher-Nachher-Läufe am 17.12.2026 und Referenztests mit echten Bolo-/Oxyd-Adaptern. Optionalen Pilot ohne Referenzpfade ausdrücklich überspringen, mit vollständigen Pfaden tatsächlich ausführen; subprocess-basierte Tests entfernen NODE_TEST_CONTEXT, damit Node den Untertest nicht als rekursiven Testlauf unterdrückt. ws 8.18.3 zeigte einen Audit-Befund; 8.23.3 ist fixiert, anschließend npm ci und npm audit ohne Befunde sowie Transport-/MCP-Tests erfolgreich.

## Verbraucherrobustheit, 17.12.2026 – Entwicklungsstand 0.18.0

Antwortfristen müssen auch den Verbindungsaufbau abdecken. Bei Zeitablauf die betroffene Verbindung samt Warteslots und Timern abschließen; neue Verbindungen dürfen keine späten Antworten der alten übernehmen. Ein Timeout beweist nicht, dass die Aktion nicht ausgeführt wurde: keine automatische Wiederholung mutierender Befehle.

Gemeldete Fähigkeiten müssen mit durchgesetzten Budgets übereinstimmen. Grenzen einmal validieren und kopieren; sowohl Schrittbetrieb, Reset, terminierte Aktionen als auch Echtzeit und Replayprüfung darauf abstellen. Ein importiertes Replay darf keine höheren Grenzen selbst autorisieren. Nachweis durch neue Tests oberhalb der alten 20000-Tick-/2048-Ereignis-/512-Beobachtungsgrenzen sowie kleinere Echtzeit-/Resetbudgets.

Beispiele und Testadapter aus einer Quelle pflegen; neue ausgelieferte Beispieldateien ausdrücklich in öffentliche Freigabeliste und Paketgrenzentest aufnehmen. Ein funktionierendes Repositorybeispiel allein ersetzt keine Prüfung des Paketinhalts.
