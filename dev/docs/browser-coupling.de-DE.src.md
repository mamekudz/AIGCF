# Authentifizierte lokale Browserkopplung

Stand 17.12.2026, Entwicklungsstand 0.23.0: lokal implementiert und unter Windows x64 mit Chromium/Python geprüft. `src/browser-coupling.mjs` ist ein ausdrücklich gestarteter Node-Host; `src/browser-connection.mjs` ist der Browserclient. Keine Änderung der bisherigen Loopback-REST-/WebSocket-Origin-Sperren. Bestehende Chrome-Native-Messaging-Beta unverändert; diese Kopplung ergänzt einen getrennten lokalen Weg.

## Freigabe und Ablauf

`ListenBrowserCoupling({agents, port:0})` bindet ausschließlich 127.0.0.1. Lokaler Hostcode registriert Agenten-IDs mit festen Fabriken und angebotenen Profilen. Eine Fabrik erstellt z. B. ProcessAgent mit absolutem Interpreterpfad und festen Argumenten. Webseite und Protokoll können keine Programme, Argumente oder Dateipfade auswählen. Die Fabrik erhält nur die lokal ausgewählte Profilkopie; registrierte Programme müssen vertrauenswürdig sein. Keine Betriebssystem-Sandbox oder Prozessgruppenverwaltung.

Nur die zurückgegebene lokale API kann `Grant({origin, agent, requirements, options})` aufrufen. Es gibt keinen HTTP-Endpunkt zur Freigabe. Genaue kanonische HTTPS-Origin oder ausdrückliche HTTP-Loopback-Origin erforderlich; null/file, Pfade, Credentials und Wildcards unzulässig. Vor Freigabe Profil/Fähigkeiten und Seedoptionen prüfen. Jede Freigabe bindet genau diese Origin, Agenten-ID, Profilwahl und eine Steuerverbindung. Keine fremden Teilnehmer-/Sitzungs-IDs akzeptieren.

Die Freigabe liefert ein kryptografisch zufälliges 256-Bit-Ticket, URL ohne Geheimnis, Freigabe-ID und Ablaufzeit. Ticket standardmäßig 60 Sekunden gültig, einmal verwendbar; hostseitig nur Hash als Suchschlüssel. Verbrauch erfolgt vor Prozessstart und bleibt auch bei Startfehler verbraucht. Im Beispiel überträgt der Benutzer das Ticket aus dem eigenen Terminal in ein Passwortfeld; danach Feld und Clientkopie löschen. Kein URL-Parameter, Cookie, localStorage, Log oder persistierte Konfiguration für das Ticket. Keine Terminals mit gültigen Tickets weitergeben.

Der Browser öffnet `/couple` per WebSocket (`ws:` auf HTTP-Loopback, `wss:` bei TLS) und sendet zuerst `{type:"pair",protocol:"aigcf-browser/1",ticket}`. Der allgemeine Client `browser-connection.mjs` akzeptiert beide Loopback-Schemata; HTTPS-Seiten, insbesondere WebKit, brauchen `wss:`. Der Host prüft tatsächliche Host-Adresse und Browser-Origin vor Upgrade, danach Ticketbindung. CORS ist kein Authentifizierungsersatz. Antwort: gewähltes Profil/Modus/Zeitautorität, Session- und Episodenkennung sowie genehmigte Episodenoptionen. Der Browser initialisiert seine Spielwelt selbst anhand dieser Optionen; das Kopplungsmodul enthält keine Engine.

Danach `observe` mit monotoner Request-ID, aktueller Episode, Tick und profilierten Daten. Genau eine Anfrage darf offen sein. Im Schrittmodus beginnt der Tick bei Null und steigt pro Anfrage um eins; in live muss er streng steigen. Agentenantworten werden gegen das Aktionsschema geprüft und mit derselben Episode und demselben Tick zurückgegeben. Keine automatische Anwendung in einer Engine, keine Wiederholung oder Warteschlange. Der Client muss vor Anwendung seine aktuelle Episode, Rechte und gegebenenfalls Live-Frist prüfen.

`reset` nur bei angebotener reset-Fähigkeit und ohne offene Anfrage: neue Episodenkennung, Tickzählung wieder ab Null, geprüfte Optionen. Das ist die Bestätigung einer neuen Episodenbindung, kein versteckter Engine-Reset. Die Seite setzt ihre Welt anschließend selbst zurück. Alte Episoden, wiederholte Ticks/IDs, unbekannte Felder und zusätzliche Befehle schließen die Verbindung. Parallele Freigaben erhalten getrennte Agentenprozesse und Kennungen.

## Widerruf, Abbruch und Grenzen

`Revoke(id)` entwertet ein ungenutztes Ticket oder schließt die aktive Verbindung. `StopAll()` entwertet alle Tickets, verwirft weitere Antworten und beendet die eigenen Agenten; danach keine neuen Freigaben auf dieser Dienstinstanz. `Close()` schließt zusätzlich den Listener. Trennung, Prozessfehler, ungültige Nachrichten und Clienttimeout werden nicht automatisch repariert. Eine erneute Freigabe muss lokal erfolgen. Nach Widerruf werden auch verspätete Ergebnisse nicht mehr gesendet.

Maximal 16 Freigaben/aktive Verbindungen zusammen, acht WebSockets, 32 TCP-Verbindungen, zwölf Upgradeversuche pro Sekunde, 120 Nachrichten pro Sekunde und Verbindung. Frames und Ausgangspuffer auf 65.536 Byte begrenzt, binäre Frames und Kompression nicht angeboten. Nicht authentifizierte Verbindung nach drei Sekunden schließen. Aktive Freigabe standardmäßig fünf Minuten gültig, lokal begrenzt auf höchstens eine Stunde. Ablauf beendet den Agenten. Keine unbegrenzte Sitzung oder automatische Wiederverbindung. ProcessAgent-Fristen gelten zusätzlich.

Origin-Bindung schützt nicht vor fremdem Code/XSS innerhalb derselben freigegebenen Origin. Ticketbesitz ist eine lokale Steuerberechtigung, keine Personenerkennung oder offizielle Wettbewerbsidentität. Seiten müssen entsprechend vertrauenswürdig sein. Das Rasterbeispiel wurde mit lokaler HTTP-Seite und ab 0.31.0 zusätzlich mit lokalem HTTPS/WSS auf Loopback geprüft. Ab 0.34.0 darf die Unity-Web-Seite auf einer privaten LAN-HTTPS-Origin liegen; die Kopplung bleibt Loopback. Ab 0.35.0 ist Playwright Firefox für HTTP, Loopback-HTTPS und die LAN-HTTPS-Seite gesondert geprüft. Safari, öffentliche Zertifikate und Remote benötigen eigene Abnahme. Kein Remote-Hosting oder allgemeiner Login implementiert. `ListenBrowserCoupling({ tls })` liefert `wss://127.0.0.1` mit demselben Host- und Origin-Schutz. Ab 0.35.1 erzeugt die lokale Zertifikatshilfe unter macOS und Linux das vorhandene OpenSSL direkt; Windows bleibt beim bisherigen WSL-Aufruf.

## Sichtbarer lokaler Schnellstart

Im Entwicklungscheckout, nach `npm ci` und `npm run build`, Python ab 3.10:

```powershell
$env:AIGCF_PYTHON = python -c "import sys; print(sys.executable)"
npm run example:grid-browser
```

Die ausgegebene lokale Seitenadresse öffnen, Ticket binnen 60 Sekunden aus dem Terminal ins Feld kopieren und Connect drücken. Run eight steps löst die Aufgabe sichtbar. Reset episode beginnt mit neuer Kennung. Disconnect oder Ctrl+C beendet die Steuerung. Nach Ablauf/Trennung für eine neue Freigabe den lokalen Beispielprozess erneut starten; keine dauerhafte Installation. Der Seitenserver gibt nur explizit freigegebene Beispieldateien und die geheimnisfreie Dienstadresse aus. Keine Spielquellen, lokalen Konfigurationen oder Tickets über HTTP abrufbar.

## Tatsächlich geprüfte Fälle

`npm run test:profiles`, `npm run test:coupling`; auch in test:challenge, test:transport und npm test eingebunden. Für echte Chromium-Tests `AIGCF_REFERENCE_ROOT` auf einen lokalen Oxyd-ai-challenge-Ordner mit Playwright/deps.mjs setzen; ohne diese Voraussetzung werden Browserfälle ausdrücklich übersprungen. `npm run test:linux-grid` wiederholt auf Ubuntu 24.04 in WSL2 die Prozess-, Raster- und Browserfälle mit Playwright 1.62.1 und headless Chromium. Dafür werden Node 22.19.0, NSS und ALSA lokal entpackt, ohne die Windows-Installation zu ersetzen. macOS bleibt aus.

Native Python-Referenz und echte Browserkopplung: identische acht Aktionen und Ergebnis, Aktionsnachspiel, Reset mit neuer Episode, sichtbare Bedienung. Schutzfälle: falsche Origin/Host, verbrauchtes/abgelaufenes Ticket, Ablauf aktiver Freigabe, fehlende Authentifizierung, keine unbekannte Agentenwahl, alte Episode, doppelter Tick, Zusatzbefehl, fehlende Reset-Fähigkeit, zwei isolierte Verbindungen, Widerruf während ausstehender Anfrage und globaler Stop. Bestehende 0.2.0-Transporte bleiben separat geprüft.
