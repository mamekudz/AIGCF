# Erste Unity-Integration

Entwicklungsstand 0.35.0, lokal und unveröffentlicht. Das UPM-Paket unter `unity/com.aigcf.integration/` enthält C#-Laufzeit, Inspector-Komponente, importierbare Raster-Beispielszene, Editor-Menü und gemeinsame Konformitätsprüfungen. Windows-Editor 2022.3.13f1 und eigenständiger Windows-x64-Player (Mono, DX11) sind grafisch abgenommen; natives Windows-IL2CPP ist ab 0.32.0 automatisiert abgenommen; Live-Modus mit Engine-Uhr ab 0.33.0; WebGL/IL2CPP unter lokalem HTTP in Edge ist ab 0.26.0 und unter lokalem HTTPS/WSS ab 0.31.0 separat geprüft; ab 0.34.0 zusätzlich eine HTTPS-Seite auf einer LAN-Origin mit Loopback-WSS; ab 0.35.0 Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS. Andere Versionen, macOS, Linux, öffentliche Zertifikate und Safari bleiben offen.

## Installation und sichtbarer Lauf

1. Im AIGCF-Checkout `npm ci` und `npm run build` ausführen. Python ab 3.10 bereitstellen.
2. Unity-Projekt mit 2022.3 anlegen. Unter Window → Package Manager → + → Add package from disk die Datei `unity/com.aigcf.integration/package.json` wählen. UPM löst die festgelegte Abhängigkeit `com.unity.nuget.newtonsoft-json` 3.2.1 auf; Lizenzhinweise des Pakets erhalten.
3. Im Paket den Sample **Grid reference** importieren und `Grid.unity` öffnen. Alternativ erzeugt **AIGCF → Create grid reference scene** die Szene unter `Assets/AIGCF/Grid.unity`. Nicht gespeicherte Szenenänderungen werden vorher abgefragt. Die Komponente `GridDemo` hält das generierte Profil als TextAsset; `StepDelaySeconds` steuert ausschließlich die sichtbare Pause zwischen Schritten.
4. Im AIGCF-Terminal `AIGCF_PYTHON` auf den absoluten Interpreterpfad setzen und `npm run example:unity-host` starten. Unter PowerShell beispielsweise `$env:AIGCF_PYTHON = 'C:/Pfad/python.exe'`. URL und einmaliges Ticket werden nur im lokalen Terminal angezeigt. Enter erzeugt ein neues Ticket; es gilt jeweils 60 Sekunden. Höchstens 16 gleichzeitig offene Freigaben/Verbindungen.
5. In Unity Play Mode starten, URL und Ticket einfügen, **Connect**, dann **Run to result**. Vier `right`- und vier `down`-Aktionen führen nach `[4,4]`: `success=true`, `steps=8`. **Verify action replay** muss dasselbe Ergebnis liefern. **Reset episode** setzt die Welt nach bestätigtem Episodenwechsel zurück; der Bot löst sie erneut. **Disconnect / Stop**, Deaktivierung der Komponente und Ende des Play Mode sperren verspätete Antworten. Ctrl+C am Host widerruft alle seine Verbindungen.

Tickets sind ausschließlich Arbeitsspeicher/Terminaldaten, keine Szenenfelder, URLs oder Dateien. `AIGCF_UNITY_TICKET` wird nur vom automatisierten Test an den eigenen Unity-Kindprozess übergeben; es wird nicht protokolliert. Die privaten API-Snapshots gehören nicht in dieses Paket.

## Grenzen und Wiederverwendung

`CouplingConnection` ist die native C#-Bindung an den vorhandenen Loopback-Kopplungsdienst. Sie verwendet dessen `aigcf-browser/1`-Nachrichten und unveränderte Einmaltickets, Episoden, monotone IDs/Ticks und Widerrufe. Der Name des Protokolls wird kompatibel beibehalten; eine native Origin-Kennung ist kein Identitätsnachweis für ein Programm. Die Berechtigung entsteht durch das lokal erteilte Ticket. Es gibt keine neue öffentliche Freigabe-API, keine Lockerung der bestehenden HTTP-/WebSocket-Originprüfungen und keinen zweiten Prozess-Supervisor in C#.

Der Host startet über den vorhandenen `ProcessAgent` exakt `dev/pilots/grid/bot.py`. Browser, Node und Unity nutzen denselben Bot. Unity startet keine frei wählbaren Programme. Ein C#-Verbindungsobjekt ist einmalig verwendbar, begrenzt Nachrichten auf 65536 Byte und erlaubt nur eine ausstehende Operation mit Frist. Binärdaten, ungültiges UTF-8/JSON, doppelte JSON-Schlüssel, falsches Profil, falsche Episode/Antwortkennung und Zeitüberschreitungen führen zum Stopp. Kein automatischer Wiederverbindungs- oder Wiederholungsversuch.

Das erwartete lokale Profil wird exakt gegen die ausgehandelte Hostantwort verglichen. Diese erste Bindung bietet ausschließlich seedlose Schritte mit Host-Zeitautorität, keine vollständige C#-Neuumsetzung aller Profile oder einer freien Schemaaushandlung. Beobachtungen/Aktionen validiert weiterhin der gemeinsame Host; die Rasterwelt prüft Aktionen nochmals vor Anwendung. Die Szenenkomponente muss auf dem Unity-Hauptthread aufgerufen werden und prüft dies vor Änderungen sowie nach asynchronen Antworten. Unity-Spielzustand wird nicht in einem Netzwerkcallback verändert. Ein Generationszähler verhindert Anwendung nach Stop/Neuverbindung.

`GridWorld` enthält die diskrete Beispielregel, keine Spielphysik. Der Marker startet bei `[0,0]`, Ziel `[4,4]`, Feldgröße `[5,5]`; x zeigt rechts, y unten. Randaktionen bleiben am Rand. Ziel oder 40 Aktionen beenden die Episode. Reset setzt Welt und Journal zurück. Das nachgespielte Aktionsjournal ist ein lokaler Diagnosenachweis, kein offizielles 0.2.0-Challenge-Replay. Alte Protokollversion und Prüfer bleiben unverändert.

## Gemeinsame Prüfung und Pflege

`examples/grid.mjs` bleibt Pflegequelle von Profil und Konformitätsdaten. `BuildGameSchemas` erzeugt die JSON-Dateien unter `schemas/`; `BuildUnityData` kopiert sie und die Lizenzquellen bytegleich ins UPM-Paket. `check` erkennt Abweichungen. Die Python-Datei wird nicht separat kopiert oder verändert. Metadaten-GUIDs bleiben versioniert, damit die Sample-Szene die richtigen Komponenten und Profile findet. UPM-Dateien stehen auf der öffentlichen Entwicklungsfreigabeliste; das npm-Laufzeitpaket bleibt getrennt und enthält das Unity-Paket nicht.

`npm run test:challenge` prüft gemeinsame positive/negative Rastervektoren, Quellenidentität und Szenenreferenzen. Für die tatsächlichen C#-/Engineprüfungen zusätzlich `AIGCF_UNITY` auf den absoluten Editorpfad und `AIGCF_PYTHON` auf Python setzen, dann `npm run test:unity`. Das Werkzeug verwendet ausschließlich `.local/unity-grid`, legt dort Manifest/Testszenen an und startet eigene Editor-/Hostprozesse. Keine fremden Unity-Projekte werden bearbeitet. Pakettests sind über `testables` aktiviert. Ohne die Testhost-Umgebung meldet Unity die Python-/Negativtests als übersprungen; der automatisierte Abnahmelauf akzeptiert keine Skips oder alten XML-Berichte.

Abnahmedaten: `.local/unity-EditMode.xml`, `.local/unity-PlayMode.xml`, Import- und Laufprotokolle. Positive/negative Vektoren umfassen Acht-Schritt-Ergebnis, Rand, ungültige Aktionen, 40-Schritt-Ende und Wiederholung; Play Mode lädt die echte Beispielszene und prüft Python-Aktionen, zweimaligen Lauf, Reset, Replaygleichheit und Abbruch. Zusätzliche Testgegenstellen prüfen Handshake-Timeout, Profilabweichung, binäre/übergroße Antworten sowie falsche Episoden/Antwortkennungen.

Unity-Struktur folgt [Custom packages](https://docs.unity.cn/2022.2/Documentation/Manual/CustomPackages.html), [Pakettests und testables](https://docs.unity.cn/2022.3/Documentation/Manual/cus-tests.html) und [Samples](https://docs.unity.cn/2021.2/Documentation/Manual/cus-samples.html), geprüft am 17.12.2026. Die tatsächlich eingesetzte Editor-/Paketkombination wird zusätzlich lokal kompiliert und getestet; Herstellerdokumentation ersetzt diese Abnahme nicht.

Offen: weitere Player-Plattformen, Drei-Plattform-Matrix, Ereignis-/offizielle Replaydienste, öffentliche HTTPS-Zertifikate und Safari. Keine Veröffentlichung, Paketregistrierung oder Herstellerzertifizierung erfolgt.

## Live-Modus (0.33.0)

`grid-navigation/1` bietet `mode: live` mit Zeitautorität `engine`. `npm run test:unity-live` baut den Mono-Player, verbindet über `GridLiveGrant` und führt zwei Episoden unter Engine-Frist aus. Fehlt eine frische Aktion, wird neutrales `stay` angewandt; verspätete Antworten ändern die Welt nicht. Das ist ein Steuerbarkeitsnachweis, kein Latenzbenchmark.

## Nativer Windows-IL2CPP-Player (0.32.0)

Mit gesetztem `AIGCF_UNITY` und `AIGCF_PYTHON` baut `npm run unity:build-player-il2cpp` einen getrennten Standalone unter `.local/unity-player-il2cpp` (`GameAssembly.dll`, ohne `MonoBleedingEdge`). `npm run test:unity-player-il2cpp` startet denselben Build, verbindet über Einmalticket, führt zwei Episoden aus und schreibt unabhängig prüfbare Journale nach `.local/unity-evidence/il2cpp-player`. Die Automatisierung nutzt `AIGCF_UNITY_AUTOEXIT=1` sowie URL/Ticket/Evidence/Runs analog zum Unreal-Player; der Mono-Player unter `.local/unity-player` bleibt unverändert.

## Eigenständiger Windows-Player und gespeicherter Replaynachweis (0.25.0)

Mit gesetztem `AIGCF_UNITY` auf den Editor samt Windows-Build-Unterstützung baut `npm run unity:build-player` ausschließlich das markierte eigene Projekt unter `.local/unity-grid`. Ergebnis: `.local/unity-player/AIGCF-Grid.exe`. Den vollständigen Ordner mit `AIGCF-Grid_Data`, `UnityPlayer.dll` und `MonoBleedingEdge` zusammenhalten; die EXE allein genügt nicht. Der Player benötigt keinen laufenden Unity-Editor, wohl aber den separat gestarteten AIGCF-Host und Python. Der Build ist ein lokaler Testbuild ohne Installer, Signierung oder Veröffentlichung; reproduzierbarer Ablauf bedeutet keine zugesagte Bytegleichheit von Unity-Binaries.

Host mit `npm run example:unity-host` starten, dann Player öffnen und dieselben Schritte wie im Editor bedienen. **Step** muss `[1,0]` ergeben; **Run to result** erreicht das Ziel in insgesamt acht Aktionen. **Verify action replay**, **Reset episode**, erneuter Lauf und **Disconnect / Stop** gehören zur Abnahme. Für einen sichtbaren Abbruch kann die Inspector-Verzögerung im Play Mode vorübergehend erhöht werden; sie verändert weder Regeln noch Bot oder Aktionsfolge.

**Save verified replay** schreibt nach erfolgreicher lokaler Rekonstruktion ein neues JSON mit Profil, Aktionen, Beobachtung, Ergebnis und Unity-/Plattformkennung. Keine Tickets, Endpunkte oder Sitzungsgeheimnisse. Standardablage: `Application.persistentDataPath/grid-replays` (Windows-Player: `%USERPROFILE%/AppData/LocalLow/AIGCF/AIGCF Grid Reference/grid-replays`). Optional vor dem Start `AIGCF_UNITY_EVIDENCE` auf einen absoluten eigenen Ausgabeordner setzen. Vor Reset/Disconnect speichern; im getrennten Zustand sind die Diagnoseknöpfe gesperrt.

Unabhängige Prüfung gegen die JavaScript-Rasterreferenz:

```powershell
node dev/tools/unity-replay.mjs C:/Pfad/grid-replay.json
```

Format `aigcf-grid-diagnostic/1` bleibt strikt vom offiziellen 0.2.0-Replay getrennt. Der Prüfer rekonstruiert alle Aktionen, vergleicht Profil, Endbeobachtung und beide Ergebnisse und weist manipulierte Daten zurück. Er ist zunächst für die abgenommenen WindowsEditor-/WindowsPlayer-Nachweise vorgesehen. Er bestätigt Konsistenz, keine menschliche Herkunft oder kryptografische Echtheit.

Grafische Abnahme am 17.12.2026: je zwei echte Editor-/Player-Läufe mit unverändertem `dev/pilots/grid/bot.py`, viermal Erfolg nach acht identischen Aktionen. Alle vier gespeicherten Journale unabhängig verifiziert. Sichtbar geprüft: Verbinden, Player-Einzelschritt, Lauf, Reset, Replayprüfung/-export und Trennen; zusätzlich Editor-Abbruch vor dem Ziel, anschließend unveränderte Position `[3,0]`. Schrift und Kontrast wurden nach der ersten Sichtprüfung verbessert. Lokale Nachweise: `.local/unity-gui-evidence/verification.json`, `player-replay.jpg`, `editor-replay.jpg`, `editor-stop.jpg`. Diese privaten Arbeitsartefakte werden nicht exportiert.

## Web-Erweiterung ab 0.26.0

Die [Unity-Web-Brücke](unity-web.de-DE.src.md) ergänzt Browser-WebSocket, echte Origin-/Einmalticketbindung, dieselbe C#-Rasterwelt und Replaydownload. Gesonderter Build und echter WASM-Lauf in Edge sind bestanden; der native Windows-Nachweis ersetzt diese separate Prüfung nicht. Status und Plattformgrenzen stehen in der Übergabe. Die obigen 0.25.0-Bediennachweise bleiben historische Abnahmen des nativen Stands.
