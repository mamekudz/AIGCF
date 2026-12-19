# Unity-Web-Brücke

Entwicklungsstand 0.35.1, ausschließlich lokal. Die native Unity-Bindung wird um WebGL ergänzt. Build und tatsächliche Abnahme werden in der Übergabe mit Umgebung und Grenzen festgehalten; eine allgemeine öffentliche HTTPS-/Browser-/Plattformfreigabe folgt daraus nicht.

## Ablauf

Unity verwendet weiterhin die importierbare Grid-Szene und C#-Rasterregeln. CouplingConnection prüft Profil, Modus, Zeitautorität, Felder, Episoden, IDs und Ticks. Nur der Transport wechselt im WebGL-Player zu BrowserSocket und Plugins/WebGL/Aigcf.jslib. Browser-WebSocket und JavaScript-Timer ersetzen native Sockets und Timerthreads; Antworten gehen über SendMessage in den Unity-Hauptthread. Native Editor-/Windows-Verbindung bleibt erhalten. Die Brücke enthält keinen Agenten oder Spielregeln.

Die tatsächliche Browser-Origin wird vom Browser gesetzt. Der vorhandene Loopback-Host erteilt ein einmaliges, 60 Sekunden gültiges Ticket für exakt die lokale Seiten-Origin, das gemeinsame Profil und den fest registrierten Python-Bot. Keine Origin-Vortäuschung im Web-Build, keine Freigabe-API im HTTP-Server, keine Programmauswahl durch die Seite. Tickets bleiben in Terminal/Arbeitsspeicher, werden nach Connect aus dem Passwortfeld gelöscht und nicht in URLs, lokale Ablagen oder Replays geschrieben. Host-Ablauf, Revoke und Prozessaufsicht bleiben unverändert.

Transport: eine offene Anfrage, 65536 Byte je Textnachricht, keine Binärantworten, Frist, kein automatisches Wiederholen/Wiederverbinden. Stop entfernt Timer und Socketcallbacks, verwirft verspätete Ergebnisse und sperrt weitere Weltänderung. Die Browser-Zeitschleife steuert ausschließlich die sichtbare Pause zwischen Rasteraktionen, nicht die Spielsimulation. Eigene vertrauenswürdige Seite erforderlich; Schutz gegen Code innerhalb derselben Origin oder eine Betriebssystem-Sandbox wird nicht behauptet.

## Lokaler Schnellstart

Voraussetzungen: Node ab 22, Python ab 3.10, Unity 2022.3.13f1 samt vollständig installiertem passenden WebGL-Modul, Chromium/Edge mit WebGL. Nur das markierte eigene Projekt unter .local/unity-grid wird verwendet. Editor für dieses Projekt vor dem Build schließen.

```powershell
npm ci
npm run build
$env:AIGCF_UNITY = 'C:/Pfad/Unity.exe'
$env:AIGCF_PYTHON = 'C:/Pfad/python.exe'
npm run unity:build-web
npm run example:unity-web
```

Die lokale Seitenadresse aus dem Terminal öffnen. Nach dem Laden von Unity ein frisches Ticket eingeben; Enter im Terminal erzeugt eine neue Freigabe. Connect, Step, Run to result: Ziel [4,4], success=true, insgesamt acht Aktionen. Reset episode beginnt bei [0,0]; erneut laufen lassen. Download verified replay erzeugt nach C#-Rekonstruktion eine JSON-Datei als Browserdownload. Außerhalb des Browsers unabhängig prüfen:

```powershell
node dev/tools/unity-replay.mjs C:/Pfad/aigcf-grid-replay.json
```

Es bleibt das Format aigcf-grid-diagnostic/1, nun zusätzlich Plattform WebGLPlayer. Alter 0.2.0-Replaykern bleibt unverändert. Konsistenzprüfung ist kein kryptografischer Herkunftsnachweis. Vor Reset/Disconnect exportieren. Disconnect / Stop beziehungsweise Schließen der Seite beendet die Steuerverbindung; Ctrl+C beendet den eigenen Host.

Der lokale Server liefert ausschließlich die drei Seitendateien, vier genau bestimmte Build-Artefakte und geheimnisfreie Konfiguration. Kein allgemeiner Projektdateiserver. Host-/Originprüfung, keine CORS-Wildcards, CSP ohne freie Skriptquellen; WASM-Ausführung explizit erlaubt. Build unkomprimiert, damit kein falsch konfigurierter Content-Encoding-Header vorausgesetzt wird. Keine Serververöffentlichung, öffentliche Domain oder Herstellerzertifikatsausnahme wird angelegt. Ab 0.31.0 erzeugt `npm run example:unity-web-https` bzw. `npm run test:unity-web-https` lokal ein eintägiges Self-Signed-Zertifikat unter `.local/unity-web-https`, liefert die Seite über HTTPS und die Kopplung über WSS auf Loopback. Ab 0.34.0 liefert `npm run example:unity-web-https-foreign` bzw. `npm run test:unity-web-https-foreign` dieselbe Build-Ausgabe über HTTPS auf einer privaten LAN-Adresse; die Kopplung bleibt `wss://127.0.0.1`. Das Ticket ist an die fremde Seiten-Origin gebunden. Das ist eine lokale Nachbildung fremden Hostings, kein öffentliches CDN, keine CA und kein Remote-Agent. Unity-Playerdateien bleiben unter `.local/unity-web` und außerhalb der öffentlichen Freigabeliste/npm-Paketgrenze.

## Prüfungen und Herstellergrundlage

npm run test:challenge enthält portable Brücken-Gegenproben. npm run test:unity prüft weiterhin die native C#-Bindung. npm run test:unity-web verlangt einen tatsächlichen aktuellen WebGL-Build sowie AIGCF_REFERENCE_ROOT mit vorhandener Playwright-Anbindung und AIGCF_PYTHON. Der gesonderte Lauf lädt echtes Unity-WASM, bedient die HTML-Steuerung, exportiert zwei Replays, rekonstruiert sie unabhängig und prüft falsche Origin, falsches/verbrauchtes Ticket und Widerruf. Fehlende Voraussetzungen sind Fehler, kein vorgetäuschter Erfolg. Rohbelege und Screenshots unter .local/unity-web-evidence bleiben lokal.

Herstellervertrag: Unity [Browser-Scripting in 2022.3](https://docs.unity3d.com/ja/2022.3/Manual/webgl-interactingwithbrowserscripting.html), gelesen am 17.12.2026: jslib-Plugins, DllImport und SendMessage. Tatsächlicher Build und Lauf bleiben zusätzlich erforderlich. Nicht geprüft: öffentliche Domain/CA, macOS/Linux, Safari und Mobilgeräte. Diese Matrix ist weiterhin Planung.

## Firefox (0.35.0)

Playwright Firefox 153 (nicht die Desktop-Installation) ist gegen dieselbe Unity-Web-Ausgabe geprüft: `npm run test:unity-web-firefox` über lokales HTTP, `npm run test:unity-web-firefox-https` über Loopback-HTTPS/WSS und `npm run test:unity-web-firefox-https-foreign` über die LAN-HTTPS-Seite zu Loopback-WSS. Je zwei Läufe, acht identische Aktionen und unabhängige Replayprüfung. Voraussetzung: Playwright-Firefox im Referenzprojekt (`npx playwright install firefox` unter `AIGCF_REFERENCE_ROOT`). Edge bleibt der bisherige Standardlauf.

## Fremd gehostete HTTPS-Seite (0.34.0)

Die Seite läuft auf `https://<LAN-IPv4>:<Port>` mit eigenem eintägigem Self-Signed-Zertifikat unter `.local/unity-web-https-foreign`. Die Kopplung bleibt Loopback-WSS mit dem Loopback-Zertifikat. Edge 159 unter Windows, `ignoreHTTPSErrors`, Unity 2022.3.13f1: zwei Läufe, acht identische Aktionen, unabhängige Replayprüfung, Ablehnung einer Loopback-Freigabe von der LAN-Seite, Widerruf und verbrauchtes Ticket. Optional setzt `AIGCF_FOREIGN_HTTPS_HOST` die LAN-Adresse. Ohne private IPv4-Adresse außer Loopback/Link-Local schlägt der Start fehl.

## Lokale Build-Voraussetzung am 17.12.2026

Der erste Build fand die vorhandenen WebGL-Verzeichnisse, jedoch fehlte UnityEditor.WebGL.Extensions.dll in der Editorinstallation. Das passende Hersteller-Modul wurde mit Hersteller-Prüfsumme und gültiger Authenticode-Signatur geprüft, die fehlende Datei extrahiert und vom Betreiber mit Administratorrechten ergänzt. Vor dem erneuten Build wurde Bytegleichheit per SHA-256 bestätigt. Keine Dateisperre oder Windows-Berechtigung wurde umgangen. Der portable Extraktor liegt ausschließlich unter .local; weder Unity-Binaries noch Installationshelfer gehören zum AIGCF-Export. Dieser Umgebungsbefund ist von Fehlern der Brücke zu unterscheiden.

## Abnahme 0.26.0

Vollständige Hub-Installation 2022.3.13f1-x86_64: 12.374 Moduldateien vorhanden, Größen gegen Herstellerpaket und zentrale Dateien zusätzlich per SHA-256 abgeglichen. Der erste fehlerhafte Editorordner wird nicht weiter verwendet. Echter IL2CPP-/WASM-Build, Edge 159.0.4402.55 unter Windows, Python 3.12. Zwei Läufe mit identischen acht Aktionen, Ziel [4,4], Reset, zwei Browserdownloads und unabhängige Rekonstruktion bestanden. Falsche Origin, falsches/verbrauchtes Ticket und Widerruf während des Laufs sperren Steuerung; nach Widerruf keine verspätete Weltänderung. Keine Ticketwerte in Requests-URLs oder Replaydateien, keine Page-Fehler im erfolgreichen Lauf. A markiert den Agenten; die HTML-Leiste steuert die Web-Szene, die native Bedienleiste bleibt Editor/Player vorbehalten.

Nachweise: .local/unity26-web-build-command.log, unity26-web-test.log und .local/unity-web-evidence/verification.json mit Browserversion, Bot-Hash, Build-Fingerabdruck und Replay-Hashes. Screenshots run-1.png/run-2.png. Unveränderte Python-Pflegequelle dev/pilots/grid/bot.py. Der Test erzeugt und prüft neue Downloads; vorhandene Dateien reichen nicht als Erfolg. Keine Veröffentlichung durchgeführt.
