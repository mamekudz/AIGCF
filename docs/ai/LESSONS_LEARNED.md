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

Headless Chromium unter WSL braucht NSS und ALSA, auch wenn der übrige Grafikstapel schon vorhanden ist. Ohne Administratorrecht lassen sich die Ubuntu-Pakete lokal entpacken und über den Bibliothekspfad nutzen. Der Windows-Edge-Kanal aus der vorhandenen Playwright-Hilfe startet diese Linux-Bibliothek nicht.

Release-Einträge ohne Datum erscheinen als „In Entwicklung“. Das ist kein zulässiger Status: jeder Eintrag braucht Datum und Uhrzeit. Fehlt ein eigener Zeitpunkt, gilt die vorherige Zeit plus eine Minute. Eine rekonstruierte Zeit belegt keine getrennte Veröffentlichung. Framework, Chrome und Protokoll sind unterschiedliche Versionsachsen.

Unity-Web setzt den Status seit dem Live-Modus auf `Connected (steps)` bzw. `Connected (live)`. Browserabnahmen müssen diesen Präfix prüfen; ein exakter Vergleich mit `Connected` ist ein falscher Fehlschlag. Eine HTTPS-Seite auf einer LAN-Origin zu Loopback-WSS braucht ein eigenes Seitenzertifikat; das Loopback-Zertifikat der Kopplung bleibt getrennt.

Maßgebliche Details: [Regeln](../../AGENTS.md), [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md), [Training](../../dev/docs/bolo-learning.de-DE.src.md), [offene Probleme](KNOWN_ISSUES.md).

## Adapter-Regressionen, 17.12.2026 – lokal behoben in 0.17.2

Ein abgelehntes Bereinigungs-Promise darf den serialisierten Dispatcher nicht dauerhaft blockieren. Alle Treiber unabhängig aufräumen, das Ende aller Versuche abwarten, Fehler diagnostisch aufbewahren und beim endgültigen Schließen melden. Synchrone Treiberfehler und asynchrone Ablehnungen getrennt testen.

Neutrale Warteaktionen sind Adapterwissen. Weitere Pflichtfelder und Ein-Tick-/Ein-Zeilen-Grenzen müssen auch bei atTick gelten; Eingaben vor dem ersten Warteschritt validieren. Die aufgezeichneten Warteschritte müssen separat nachspielbar sein. Fehlende Replay-Profilbezeichner bereits vor dem Öffnen des Treibers abweisen.

Nachweise: neue Fälle in dev/tests/challenge.test.mjs, Vorher-Nachher-Läufe am 17.12.2026 und Referenztests mit echten Bolo-/Oxyd-Adaptern. Optionalen Pilot ohne Referenzpfade ausdrücklich überspringen, mit vollständigen Pfaden tatsächlich ausführen; subprocess-basierte Tests entfernen NODE_TEST_CONTEXT, damit Node den Untertest nicht als rekursiven Testlauf unterdrückt. ws 8.18.3 zeigte einen Audit-Befund; 8.23.3 ist fixiert, anschließend npm ci und npm audit ohne Befunde sowie Transport-/MCP-Tests erfolgreich.

## Verbraucherrobustheit, 17.12.2026 – Entwicklungsstand 0.18.0

Antwortfristen müssen auch den Verbindungsaufbau abdecken. Bei Zeitablauf die betroffene Verbindung samt Warteslots und Timern abschließen; neue Verbindungen dürfen keine späten Antworten der alten übernehmen. Ein Timeout beweist nicht, dass die Aktion nicht ausgeführt wurde: keine automatische Wiederholung mutierender Befehle.

Gemeldete Fähigkeiten müssen mit durchgesetzten Budgets übereinstimmen. Grenzen einmal validieren und kopieren; sowohl Schrittbetrieb, Reset, terminierte Aktionen als auch Echtzeit und Replayprüfung darauf abstellen. Ein importiertes Replay darf keine höheren Grenzen selbst autorisieren. Nachweis durch neue Tests oberhalb der alten 20000-Tick-/2048-Ereignis-/512-Beobachtungsgrenzen sowie kleinere Echtzeit-/Resetbudgets.

Beispiele und Testadapter aus einer Quelle pflegen; neue ausgelieferte Beispieldateien ausdrücklich in öffentliche Freigabeliste und Paketgrenzentest aufnehmen. Ein funktionierendes Repositorybeispiel allein ersetzt keine Prüfung des Paketinhalts.

## Python-/Bolo-Referenzlauf, 17.12.2026 – Entwicklungsstand 0.19.0

Ein schneller synchroner REST-Bot kann trotz serieller Aufrufe das Beobachtungslimit erreichen. Der erste Probelauf scheiterte mit `rate_limit`; `src/transport.mjs` begrenzt Beobachtungen auf 24/s und gemeinsame Aufrufe auf 100/s. 75 ms Pause vor jeder Botentscheidung hält den Beispielclient darunter, ohne den kontrollierten Simulationstakt zu verändern. Schutzlimits nicht für ein Beispiel erhöhen und fehlgeschlagene Aktionen nicht automatisch wiederholen.

Beim Python-Port des bestehenden Tracking-Bots JavaScript-Rundung mit `floor(x + 0.5)` nachbilden; Python-`round` hat andere Halbwertregeln. Aktionsparität auf dem tatsächlichen JSON-Transport prüfen, der JavaScripts negatives Nullzeichen zu Null normalisiert. Nachweis: 240 Vergleichsfälle und Halbwertfälle in `dev/tests/bolo-reference.test.mjs`.

Zwei verifizierte Läufe dürfen unterschiedliche Wandzeiten haben. Ausschließlich `elapsedMs` und `log[].atMs` beim Vergleich ausnehmen, Originalreplays vollständig aufbewahren. Gleiche Endwerte allein wären kein Nachweis gleicher Aktionen oder Beobachtungen. Ein neu installiertes lokales Setup mit bereitgestellten Spielquellen ist außerdem keine externe Erstinstallation aus öffentlichen Downloads: Der vollständige Bolo-Adapter fehlt derzeit in der öffentlichen Spielausgabe.

## Externe Testerpakete, 17.12.2026 – Entwicklungsstand 0.20.0

Ein sauberer Checkout reicht nicht als Installationsnachweis, wenn der Spieladapter nur lokal vorhanden ist. Quellen explizit getrennt verpacken, Abhängigkeiten über Lockdateien binden und den tatsächlichen Satz mit leerem npm-Cache außerhalb beider Quellprojekte installieren. Lokale npm-Verknüpfungen erst nach Erreichen des endgültigen Zielpfads erzeugen; andernfalls können sie auf das temporäre Entpackverzeichnis zeigen. Nachweis: `dev/tests/tester-kit.test.mjs` und `.local/tester-full-tests.log`.

Lokale Arbeitsdaten dürfen npm-Links enthalten. Die Prüfung eines nebenwirkungsfreien Gulp-Imports darf diese Einträge erfassen, aber nicht verfolgen oder als verbotene öffentliche Dateien behandeln. Die öffentliche Freigabeliste behält ihre eigene strikte Linkprüfung. Beobachtung und Korrektur: `dev/tests/project.test.mjs`, Gesamtlauf 99/99 erfolgreich.

## Eingabezustand und Replays, 17.12.2026

Begrenzung muss pro Simulationstick vor der Physik wirken und ihren Zustand über API-Stapel erhalten. Angeforderte und tatsächlich angewandte Eingaben unterscheiden; native angewandte Replays nicht doppelt filtern. Profil und Parameter gehören zur Replayidentität. Optionaler Eingabezustand in Beobachtungen benötigt auch einen optionalen Vertragsparameter: sonst akzeptiert der Treiber die Beobachtung, aber das Transport-Gate lehnt sie ab. Nachweis: Oxyd solo-clock.test.mjs und die gemeinsamen Challenge-/Eingabetests. Systemaktionen wie Pause/Fortsetzen dürfen nicht durch Gameplay-Tastenintervalle blockiert werden.

## Schema- und Kopplungsabnahme, 17.12.2026

Konformität muss dieselben Daten über native und echte Browserwege prüfen. Reine WebSocket-Tests mit manuell gesetztem Origin ersetzen keine Browserprüfung. Tickets vor Prozessstart verbrauchen, Verbindungen vor dem Warten auf Prozessende widerrufen und Antworten nach Widerruf verwerfen. Ein Reset bestätigt eine neue Episode, setzt aber nicht heimlich die Engine zurück. Nachweis: game-profile.test.mjs und browser-coupling.test.mjs in 0.23.0.

Der Read-only-Gulp-Importtest vergleicht den Dateibaum. Parallel neu angelegte Diagnose-/Referenzlogs können ihn trotz nebenwirkungsfreiem Import scheitern lassen. Gesamtabnahme ohne unabhängige parallele Dateierzeugung ausführen; den Snapshot nicht abschwächen. Erster 0.23.0-Gesamtlauf scheiterte daran, der abschließende Lauf bestand mit 132 Tests und einem erklärten Installer-Skip.

## Unity-Paketabnahme (17.12.2026)

UPM-Newtonsoft wird als vorkompilierte Newtonsoft.Json.dll referenziert, nicht über einen erfundenen Unity.Newtonsoft.Json-Assemblynamen. Native Socketaufgaben greifen nicht direkt auf Szenenobjekte zu; Komponenten prüfen den Hauptthread und verwerfen alte Antworten anhand der Verbindungsgeneration. Engine-Abnahme braucht tatsächlich importierte Szene, passende Testassemblies, aktivierte testables, frische XML-Berichte und tatsächlichen Python-Host. Portable JSON-Prüfungen oder Editor-Quellcode allein belegen keinen Player-/Web-Build.

## Grafische Unity-Abnahme (17.12.2026, bestätigt)

Quelle: 0.25.0, tatsächliche Windows-Editor-/Player-Bedienung. Headless-Erfolg verdeckte zunächst zu kleine, kontrastarme IMGUI-Beschriftung. Komponentenlokale Schrift-/Kontrastanpassung und erneuter sichtbarer Lauf behoben dies. Vier reale JSON-Exporte gegen die unabhängige JavaScript-Referenz prüfen; ein reiner C#-Selbstvergleich genügt dafür nicht. Inspector-Verzögerung nur zur Sichtprüfung verändern und beim Ende des Play Mode auf den gespeicherten Standard zurückfallen lassen. Allgemeine Tests erst nach Schließen des Editors ausführen, da dessen Library-Schreibvorgänge sonst die projektweite Nur-Lese-Importprüfung stören.

## Unity-Web-Abnahme (17.12.2026, bestätigt)

Ein vorhandener WebGLSupport-Ordner beweist keine vollständige Installation. Hier fehlten neben Editor-Erweiterung auch Modulregistrierung und Buildprogramme; die richtige vom Hub verwaltete Installation und vollständiges Modul lösten den Blocker. Keine Einzel-DLL als ausreichenden Reparaturnachweis behandeln. Native Timerthreads im Web durch Browser-Timer beziehungsweise Unity-Framefortsetzung ersetzen. HTML-Steuerung erst nach createUnityInstance bereitstellen; frühe Szenenereignisse sind noch kein bedienbarer Loaderabschluss. Ein verweigertes WebSocket-Upgrade erzeugt in Playwright einen Socketfehler und anschließend Close; negative Tests müssen den tatsächlichen geschlossenen Kanal und gesperrte Steuerung prüfen, statt einen erfundenen C#-Fehlertext vorauszusetzen. Screenshot zusätzlich zur numerischen Abnahme: fehlendes Glyph im Web-Font durch ASCII-Agentenmarkierung beheben.

## Unreal 5.8.4 (17.12.2026, bestätigt)

Quelle: UE `LwsWebSocket.cpp`, `Actor.cpp`, `GameInstance.cpp` und erneute Commandlet-Abnahme 0.27.0. LWS setzt die Origin selbst; ohne zusätzlichen Header gelingt die Kopplung am unveränderten Host. `TryGetNumberField` allein prüft den JSON-Typ nicht. Im Commandlet ohne `BeginPlay` belegt vorhandener Blueprint-Bytecode keine Ausführung: `FEditorScriptExecutionGuard` nur um `ProcessEvent` legen und den Zustandswechsel prüfen. Zum Abbruchtest die tatsächliche Python-Antwort vor Verarbeitung der Game-Thread-Aufgabe abfangen. Welt vor `Shutdown` merken und auch bei Fehlern zerstören. Das exportierte Plattformfeld lautet `WindowsEditor`. Beim Neubau nur die generierten Assets im markierten Projekt ersetzen, damit keine alten Pakete in den neuen Test eingehen.

Am 18.12.2026 verbrauchte ein Connect in `BeginPlay` die 10-Sekunden-Frist, während der Editor noch initialisierte. Die Kopplung erst nach zwei laufenden Spielticks starten und Zellen erst im bereiten Zustand erzeugen. Das Engine-Grundmaterial übernahm den Farbparameter nicht; ein unbeleuchtetes Material mit Vektorparameter `Color` färbt Agent und Ziel sichtbar. Cyan enthält dort hohe Grün- und Blauwerte, nicht vorwiegend Blau. Das verpackte Spiel meldet die Plattform `Windows`. Erwartete negative Sitzungsenden im Commandlet nicht als `Error` protokollieren: `-unattended` wertet solche Meldungen als Prozessfehler, obwohl die Prüfung bestanden hat.

## Unity-Web HTTPS/WSS (18.12.2026, bestätigt)

Eine HTTPS-Seite blockiert `ws://`-Kopplung im Browser. `ListenBrowserCoupling({ tls })` muss `wss://` liefern; `CouplingConnection` darf `wss` auf Loopback `/couple` akzeptieren. Self-Signed-Zertifikat und Schlüssel bleiben unter `.local/unity-web-https`, nicht im öffentlichen Export. Nach Schema- oder Paketänderung den WebGL-Build neu erzeugen, sonst scheitert der Quell-Fingerabdruck. Natives Windows-IL2CPP ist vom WebGL-IL2CPP/WASM-Build getrennt: fehlendes Hub-Modul `windows-il2cpp` blockiert nur den Standalone-Player, nicht den Web-Lauf. Nach Hub-Installation die `Variations`-Ordner und `GameAssembly.dll` prüfen; ein Hub-Exitcode 0 allein belegt keine Moduldateien. Für den Player-Build reichen VS Build Tools mit MSVC; ein fehlgeschlagener Community-Installer ist kein automatischer Abbruch.

## macOS- und WebKit-Befunde zu 0.35.0 (19.12.2026, bestätigt)

Quelle: externer Bericht stone-cube#134 und Codeabgleich; Korrektur in 0.35.1, Commit `0172c6e`. Windows-WSL-OpenSSL ist kein macOS-Pfad; außerhalb von Windows das System-`openssl` verwenden. Eine HTTPS-Seite braucht `wss:` auch im allgemeinen Browserclient, nicht nur in `CouplingConnection`. Private Pfadprüfung darf Betriebssystem-Links wie macOS `/var` nicht als Projekt-Symlink werten; die Prüfung beginnt an der aufgelösten Wurzel. Node 25 ändert die Standard-TAP-Ausgabe; Skip-Nachweise den TAP-Reporter anfordern. Ein übergroßer Prozess-Handshake kann auf einem Mac die kurze Startfrist überschreiten, während der Timeout-Fall kurz bleiben muss. Rasterläufe in Playwright-WebKit ersetzen weder echtes Safari noch den Bolo-Prozesslauf.
