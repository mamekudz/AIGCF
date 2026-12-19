# Bekannte Probleme und Wissenslücken

Stand 17.12.2026. Keine GitHub-Issue-/PR-Treffer bei der initialen Repositorysuche; lokale Kennungen dienen nur der Dokumentation.

| ID / Status | Befund und Evidenz | Reproduktion / nächster Schritt |
| --- | --- | --- |
| K01 – bestätigt | Modell vermeidet Blockierungen besser als Regelbot, verliert aber zu viele Bälle; keine allgemeine Überlegenheit. Acht Test-Seeds: 4,75 statt 2,125 Verluste; 1.262,5 statt 1.437,5 Punkte. | Historischer Versuch in [Lerndokumentation](../../dev/docs/bolo-learning.de-DE.src.md); neue Seeds für weitere Auswahl, bisherige Ergebnisse nicht zum Nachoptimieren verwenden. |
| K02 – ungeklärt | Frühere Chrome-Abbrüche und unerwarteter Stopp bei weiterlaufendem Spiel beobachtet; keine abschließend bewiesene gemeinsame Ursache. | Beide Agenten in längeren Partien, Stoppauslöser und optionale Fokusdiagnose korrelieren. Fehlende Reproduktion nicht als Fehlerbehebung melden. [Native-Berichte](../../dev/docs/bolo-native.de-DE.src.md). |
| K03 – eingegrenzt | Fokus-/Tabpause unter angeschlossener Browsersteuerung abweichend; echter nativer Oberflächentest ohne Tabsteuerung bestand für beide Agenten. Einfluss einer konkreten Emulationseinstellung bleibt Vermutung. | Fokusdiagnose ab 0.2.3 optional und sitzungsgebunden. Blur allein reicht nicht: `focused:false`, Sichtbarkeit und Browserfensterzustand vergleichen. |
| K04 – extern ausstehend | Chrome 0.2.4 eingereicht, zuletzt am 17.12.2026 um ca. 08:49 Europe/Berlin im aktualisierten Dashboard „Überprüfung ausstehend“, noch nicht veröffentlicht. | Nach Freigabe tatsächliche Storeinstallation und Hostverbindung mit beiden Agenten prüfen. Aktuellen Status neu abrufen, dieser Zeitstempel ist keine Live-Anzeige. |
| K05 – bestätigte Grenze | Basisvertrag 0.2.0 ist noch nicht für beliebige seedlose, nichtdeterministische Engines oder Vektorbeobachtungen geeignet. | Erweiterungen mit passenden Profilen und unabhängigen Konformitätsfällen, kein Dummy-Seed als Reproduzierbarkeitsnachweis. |
| K06 – bestätigte Grenze | Wiederholbares altes Bolo-Replay enthält nicht automatisch alle originalen Trainingsbeobachtungen und Freigaben. | Analyse meldet begrenzte Verifikation und `trainingReady:false`; erst geprüfte Begleitdaten als Trainingsdatensatz nutzen. |
| K07 – offene Voraussetzung | Trainings-/Browserreferenzprüfungen benötigen lokale Spiel-/Browserwerkzeuge; allgemeiner Build beweist deren Ausführung nicht. | Pfade und Interpreter gemäß Fachquelle konfigurieren; Skip ausdrücklich melden. |
| K08 – offen | Build 0.24.0 am 17.12.2026 meldet 121 fehlende deutsche und je 257 Einträge für es/fr/ja/ko/ru/zh. Weitere README-Zielsprachen und Word-Übersetzungen fehlen; Social-Preview und SVG verwenden unterschiedliche Gestaltung. | Nur bei Übersetzungs-/Gestaltungsauftrag gezielt ergänzen; Vergleichsbasis nicht ohne Übersetzung vorziehen. Schnellstart und Testerinstallation liegen tatsächlich auf Englisch vor. |
| K09 – geplante Erweiterung | Lokaler Prozess-Supervisor mit Python-/Bolo-Abnahme ab 0.22.0, lokale Browserkopplung ab 0.23.0 mit Chromium geprüft. Unity: Windows-Editor, Mono-Player, natives Windows-IL2CPP ab 0.32.0, Live ab 0.33.0 und lokales WebGL/IL2CPP in Edge abgenommen. Unreal: Windows-Editor 5.8.4 ab 0.27.0 kopflos, ab 0.28.0 als sichtbares Editor-Spiel sowie verpacktes Windows-Spiel, ab 0.30.0 mit PIE und ab 0.33.0 mit Live geprüft. Ab 0.29.0 sind Raster, Loopback-Browser und der Bolo-Prozesslauf unter Ubuntu 24.04 in WSL2 abgenommen. Linux-Installationspaket und Remote-Autorisierung offen. Ein externer Bericht vom 19.12.2026 zu 0.35.0 auf macOS ARM64 meldet Rasterläufe mit Chromium und WebKit; 0.35.1 (`0172c6e`) behebt die dort genannten lokalen Fehler an OpenSSL, `wss:`, `/var`, TAP-Skip und Oversize-Handshake. Eigene macOS-Abnahme, Bolo-Prozesslauf auf dem Mac und echtes Safari bleiben offen. Lokales HTTPS/WSS für Unity-Web ab 0.31.0; ab 0.34.0 LAN-HTTPS-Seite zu Loopback-WSS; ab 0.35.0 Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS. Öffentliche CA/CDN, Safari und Remote bleiben offen. | Aufgaben T0–T6 und Konformitäts-/Plattformnachweise gemäß [Integrationskonzept](INTEGRATION_CONCEPT.md) und [Roadmap](ROADMAP.md). |
| K10 – offene Abnahme | Der neue Community-Arbeitsbereich hat noch keinen dokumentierten externen Erstinstallationstest, kein abgenommenes Demo-/Videopaket und keine erhobenen Kennzahlen. | C1–C5 im [Community-Plan](COMMUNITY_PLAN.md); [Checkliste und Abnahmekriterien](../../dev/docs/tester-checklist.en-US.md) vorbereitet, Durchführung offen; vorhandene interne Tests nicht als externe Nutzerabnahme ausgeben. |
| K11 – lokal gelöst, Weitergabe offen | In 0.20.0 liefern getrennte Tester-ZIPs den ausführbaren Bolo-Referenzadapter; Installation und Doppellauf mit leerem npm-Cache lokal geprüft. Die öffentliche [Spielausgabe](https://github.com/mamekudz/Bolo-Orignal-1986) enthält nach Prüfung vom 17.12.2026 weiterhin kein `ai-challenge`-Verzeichnis. | Konkreten Paketsatz und Bezugskanal vor Weitergabe freigeben; keine öffentliche Downloadadresse behaupten. [Installationsweg](../../dev/docs/tester-install.en-US.md). |

## Nicht belegtes Wissen

Keine vollständigen früheren Werkzeugprotokolle oder fremden Chat-Memories verfügbar. Weitere Anwendungskandidaten werden intern geprüft; daraus folgt keine abgestimmte Adapterzusage. Keine verifizierte Storeinstallation vor Freigabe. Private Einladungsannahme, zusätzliche Geschäftskonzepte und aktuelle Server-/NAS-Konfiguration werden nicht aus alten Chatabsichten abgeleitet. Notwendige private Informationen ausschließlich im privaten Bereich pflegen.

Behobene Ursachen gehören nach [LESSONS_LEARNED.md](LESSONS_LEARNED.md); hier verbleiben aktuelle Probleme und überprüfbare Grenzen.


## Ergänzung 17.12.2026

Zusätzliche private Rückmeldungen eines Verbraucherprojekts sind verfügbar und müssen vor weiteren Kompatibilitätsänderungen berechtigt geprüft werden. Der frühere Hinweis auf vollständig fehlende Integrationsrückmeldungen ist damit überholt; eine unabhängige Abnahme wird dadurch nicht ersetzt. Vertrauliche Einzelheiten bleiben unter dev/docs/internal/.

## Abgleich 17.12.2026, Entwicklungsstand 0.17.2

Fünf Adapter-/Werkzeugprobleme wurden lokal nachgestellt und korrigiert: blockierter Dispatcher nach Bereinigungsfehler, unvollständige atTick-Neutraleingabe, verspätete Profilvalidierung, veraltete ws-Abhängigkeit und fehlende optionale Pilot-Testauslassung. Regressionsnachweise und Grenzen stehen in LESSONS_LEARNED.md sowie der historischen Übergabe im Git-Stand `7d2c2ac`. Veröffentlichung am 17.12.2026 über den bestehenden Task beauftragt. Weitere private Verbraucherwünsche bleiben separat offen; die Korrekturen sind keine unabhängige Abnahme eines externen Spieladapters.

## Verbraucherhinweise, 17.12.2026

Proxy-Zeitlimit und konfigurierbare Adapterbudgets sind im lokalen Stand 0.18.0 implementiert. Die 4-MB-Transportgrenze bleibt unabhängig davon bestehen; sehr große Replays benötigen weiterhin eine passende Transport-/Dateistrategie. Ein serverseitig bereits begonnener Aufruf wird durch einen Client-Timeout nicht zuverlässig rückgängig gemacht. Loopback-Hostprüfung bleibt unverändert, localhost ist keine zulässige URL-Alternative zu 127.0.0.1. Eine externe Gegenprüfungsrückmeldung für 0.18.0 liegt inzwischen vor; Umfang und Quelle bleiben im privaten Bereich. Dies ersetzt keinen eigenen End-to-End-Lauf und keine Abnahme neuerer Eingabeprofile.

## Eingabeprofile, 17.12.2026

0.21.0 implementiert gerätespezifische Begrenzung und Offline-Kandidaten. Natürliche Startwerte sind technische Vorschläge, noch nicht durch Nutzerurteil oder repräsentative menschliche Aufnahmen kalibriert. Touch-/Gestenkalibrierung offen. Weitere Spiele benötigen eigene Profile; siehe [Fachquelle](../../dev/docs/input-profiles.de-DE.src.md).

17.12.2026: Nutzerfeedback bevorzugt bisheriges strongly_limited für natürlichere Oxyd-Bewegung. Profil 2 übernimmt diese Werte ab Oxyd 1.24.0; ältere Lösungsstrategien können durch die neuen Grenzen scheitern. Aggregierte Touch-Finger-/ID-/Gestenregeln bleiben Adapteraufgabe.

17.12.2026: Oxyd-Solosteuerung für Profil 2 lokal nachgemessen und angepasst (28/28 bekannte erste Landschaften, sieben Seeds). Keine allgemeine Lösbarkeitszusage. Kooperative Navigation und zwei reproduzierte Altfehler im Oxyd-Lern-/Strategielauf bleiben dort dokumentiert.

17.12.2026, 0.23.0: Spielprofile/Browserkopplung sind lokale neue Erweiterungen, keine vollständigen neuen Challenge-/Replaydienste. Cross-platform-Reproduzierbarkeit bleibt eine nachweispflichtige Adapterangabe; geprüft nur der Rasterfall unter Windows. Freigegebene Origins müssen vertrauenswürdig sein; Kopplung ist keine XSS- oder Betriebssystem-Sandbox.

17.12.2026, 0.24.0: Unity unterstützt hier seedlose Host-Schritte mit exakt erwartetem Profil, keine vollständige C#-Schemaaushandlung. Replays sind Raster-Diagnosejournale. Native Origin ist konfigurierter Clientkontext, keine ausführbare Identität; Einmalticket ist die Berechtigung. Grafische Bedienabnahme und Standalone-Builds nicht durch Headless-Play-Mode ersetzt.

17.12.2026, 0.25.0: grafische Editor-Bedienung und Windows-x64-Mono/DX11-Player separat bestanden; vier reale Exportjournale unabhängig geprüft. IL2CPP, Web und weitere Plattformen bleiben offen. Diagnose-Export ist derzeit nur bei bestehender Verbindung bedienbar; vor Disconnect/Reset speichern.

17.12.2026, 0.26.0: unvollständige WebGL-Installation durch Hub-Installation behoben; neue vollständige Editorinstallation geprüft. Echter WebGL-/IL2CPP-Build und lokaler HTTP-Edge-Lauf mit zwei unabhängigen Replayprüfungen bestanden. Unicode-Agentensymbol war im Web-Font unsichtbar; sichtbare ASCII-Markierung A verwendet. HTML-Steuerung erst nach vollständig geladenem Unity aktivieren. HTTPS-/Browser-/Betriebssystemmatrix und natives IL2CPP weiterhin offen.
