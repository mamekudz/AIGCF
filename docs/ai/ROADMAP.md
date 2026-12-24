# Verbindliche Entwicklungs- und Community-Roadmap

Stand: 17.12.2026. Quelle: Entwicklungs- und Community-Aufträge dieses Datums; Bestandsbasis `7d2c2ac`, AIGCF 0.18.0. **Planung**, keine Zeit-, Aufwands- oder Veröffentlichungszusage. Maßgeblich sind [Integrationskonzept](INTEGRATION_CONCEPT.md), [Architektur](ARCHITECTURE.md) und [Entscheidungen](DECISIONS.md). Aufgabenkennungen hier sind lokale Planungseinträge, keine extern angelegten Issues.

Die technischen Phasen T0–T6 und der eigenständige Arbeitsbereich [Öffentlichkeitsarbeit und Community](COMMUNITY_PLAN.md) laufen verzahnt. C1–C3 können vor Unity und Unreal beginnen. Öffentliche Aussagen richten sich nach tatsächlich demonstrierbaren und nutzbaren Ergebnissen. Abnahmen benötigen Datum, Version, Umgebung und Auslassungen; vorhandener Code allein schließt keine Phase ab.

## T0 – Bestand und Architektur

Status: Prozesshüllen ab 0.22.0; gemeinsame Spielprofile/Fähigkeiten und authentifizierte lokale Browserkopplung ab 0.23.0 implementiert. Rasterkonformität mit Python nativ und im Chromium-Browser geprüft. Teilnehmer-/Replaydienste für neue Profile und Remote bleiben offen.

- T0.1: Module, Profile, Plattformgrenzen und Überlappungen erfassen — im Integrationskonzept erledigt; keine Neuentwicklung bestehender Funktionen.
- T0.2: Gemeinsame Codebasis, Plattformmatrix und Engine-Pakete festlegen — gemeinsame Node-/Browser-Vertragsbausteine vorhanden; Plattformmatrix und Enginepakete weiterhin Zielarchitektur.
- T0.3 — teilweise umgesetzt: aigcf-game/1, geschlossene Datenschemas, Versions-/Fähigkeitenaushandlung, Vektoren, none/optional/required-Seed, unabhängige steps/live-Zeitautorität und portable JSON-Konformitätsdaten. Rasterfall: acht Python-Aktionen nativ und im Browser, Reset/Abbruch/Fehlerfälle. Alte 0.2.0-Fälle bleiben unverändert geprüft. Neue Teilnehmer-/Replaydienste und weitergehende Wiederverbindungssemantik offen. [Fachquelle](../../dev/docs/game-profiles.de-DE.src.md).
- T0.4 — Prozesskanal teilweise umgesetzt: `aigcf-process/1` mit gemeinsamen Frame-Schemas, Handshake, Korrelation und Fehlerabnahme; [Fachquelle](../../dev/docs/process-agent.de-DE.src.md). Authentifizierte lokale Browserkopplung ab 0.23.0 umgesetzt; opt-in Remote-Grenze weiterhin offen. Bestehende Loopback-Schutzprüfungen unverändert.

Abhängigkeiten: aktuelles Register und Fachquellen; berechtigter privater Kontext nur für dessen eigenen Anwendungsfall. Abnahme: nachvollziehbarer Ist-/Soll-Vergleich und abgestimmter Protokollentwurf mit positiven/negativen Vertragsfällen. Die lokalen Schemas und der Rasterfall sind technisch geprüft; echte Engine-/Plattformkonformität und allgemeine Teilnehmer-/Replaydienste stehen aus.

## T1 – Bolo 1986 als vollständige Referenz

Status: BrowserAgent, Bolo-Regelbot, Replay-/Lernwerkzeuge vorhanden. T1.2/T1.3 am 17.12.2026 lokal mit Entwicklungsstand 0.19.0 umgesetzt; externe Verteilung/Erstinstallation und vollständige Browser-/SDK-Konsolidierung offen.

- T1.1: Browser-SDK und Adapter konsolidieren; vorhandenen kleinen Worker-Regelbot und Start/Pause/Stop verwenden.
- T1.2 — lokal umgesetzt: `npm run example:bolo` bündelt zwei frische Sitzungen, Beobachtungen/Aktionen, Ergebnis, Originalreplayexport, Verifikation und Vergleich ohne Wandzeit. Eigenen Dienst und Python-Prozess danach schließen. Nachweis: 323 Ticks, 81 Entscheidungen, gelöster bekannter Referenzfall; auch in frisch installierter lokaler Kopie mit identischer Enginekennung.
- T1.3 — lokal umgesetzt: Python-Port des bestehenden `tracking-1` über unveränderten REST-Client; 240 Aktionsfälle gegen JavaScript geprüft. [Englischer Schnellstart](../../dev/docs/bolo-quickstart.en-US.md) beschreibt Voraussetzungen, Grenzen und erneute Replayprüfung. Der Prozesskanal aus T2 wurde anschließend in 0.22.0 umgesetzt; diese REST-Referenz bleibt erhalten.
- T1.4 — lokal vorbereitet in 0.20.0: getrennte versionierte AIGCF-/Bolo-Testpakete mit Hashinventar und [englischer Installationsanleitung](../../dev/docs/tester-install.en-US.md). Installation mit leerem npm-Cache außerhalb beider Quellprojekte geprüft; [Checkliste und Abnahmekriterien](../../dev/docs/tester-checklist.en-US.md) sowie [Rückmeldevorlage](../../dev/docs/tester-feedback.en-US.md) am 17.12.2026 separat vorbereitet. Tatsächliche Weitergabe und unabhängige Erstinstallation bleiben offen.

Abhängigkeiten: Bolo-Adapter und lokale Spiel-/Browserwerkzeuge; neue Profilfunktionen nur nach T0. Abnahme: automatisierter vollständiger Lauf mit auswertbarem Ergebnis und verifiziertem Replay, dokumentiertem Start/Stop und ausgeführten Testfällen. Community: C1 Demo, Video und englischer Schnellstart, danach C2 externe Prüfung.

## T2 – Lokaler Agent und externe KI

Status: lokaler Prozess-Supervisor und Python-/Bolo-CLI ab 0.22.0 implementiert und auf Windows x64 geprüft. Lokale Origin-/Ticketkopplung ab 0.23.0 geprüft. Ab 0.29.0 zusätzlich Ubuntu 24.04 in WSL2 für Raster, Loopback-Browser und Bolo-Prozesslauf. Lokales HTTPS/WSS für Unity-Web ab 0.31.0; ab 0.34.0 LAN-HTTPS-Seite zu Loopback-WSS. macOS, drei Plattformpakete, öffentliche Zertifikate und Remote weiterhin offen.

- T2.1 — lokal umgesetzt: Node-ProcessAgent und CLI-Referenzlauf, begrenztes stdin/stdout-JSON, separater stderr-Puffer, Zeitlimits, Absturz/EOF, Korrelation und Beendigung eigener Prozesse. Keine Shellauswertung, Wiederholung oder automatischer Neustart. Prozessgruppen/Kindeskinder und Betriebssystem-Sandbox nicht implementiert.
- T2.2 — lokal umgesetzt: explizites Host-Agentenregister, Origin-/Host-Prüfung, einmalige ablaufende Tickets, getrennte Verbindungen/Episoden, Revoke/StopAll und Prozessbeendigung. Keine Programmauswahl durch Webseiten. Sichtbares Rasterbeispiel und Schutzfälle geprüft. Dauerhafte Benutzer-/Installationsverwaltung nicht enthalten. [Fachquelle](../../dev/docs/browser-coupling.de-DE.src.md).
- T2.3 — teilweise: Python-tracking-1 zweimal über den Prozesskanal in Bolo ausgeführt (323 Ticks, 81 Entscheidungen, beide Replays gültig und vergleichbar). Derselbe zusätzliche Raster-Python-Bot läuft nativ und über Browserkopplung. Bestehende Chrome-Native-Messaging-Beta unverändert; Windows-Loopback-Abnahme ersetzt keine HTTPS-/Browser-/Plattformmatrix.
- T2.4 — teilweise: Windows x64 zuvor geprüft. Linux x64 am 18.12.2026 unter Ubuntu 24.04.3 in WSL2 mit Node 22.19.0 und Python 3.12.3: Lockdatei-Installation, Prozesslebenszyklus, nativer Raster-Bot, headless Chromium 151 auf Loopback und Bolo-Prozesslauf zweimal 323 Ticks / 81 Entscheidungen. Nachweis `.local/linux-evidence`. Externer Bericht 19.12.2026 zu 0.35.0 auf macOS ARM64: Raster mit Chromium/WebKit einschließlich LAN-HTTPS→WSS; Bolo fehlte. 0.35.1 (`0172c6e`) behebt die gemeldeten lokalen Fehler. Eigene macOS-Abnahme und Bolo-Prozesslauf auf dem Mac bleiben offen; kein Linux-Installationspaket und keine Signierung.
- T2.5: Separate authentifizierte Remote-Verbindung gemäß T0 prüfen: TLS, Identität, Teilnehmerrechte, Abbruch und Ressourcenlimits. Keine pauschale Remote-Freigabe des heutigen Dienstes.

Abhängigkeiten: T0-Vertrag, T1-Referenzlauf, drei echte Testumgebungen und Runtime-Artefakte. Abnahme: derselbe Beispielbot steuert Bolo über den Agenten auf allen drei Betriebssystemen; parallele Sitzungen bleiben getrennt, Stoppen und Prozessfehler nachgewiesen. Nicht geprüfte Ziele bleiben offen. Remote-Teilabnahme mit nicht autorisiertem Zugriff und Verbindungsabbruch gesondert ausweisen. Community: C4-Anlass „lokaler Agent“ erst für tatsächlich geprüfte Plattformen.

## T3 – Training und SDKs

Status: Python-REST und Bolo-Training vorhanden; allgemeine Bindungen und Übertragbarkeit teilweise/offen.

- T3.1: Python-SDK kompatibel vervollständigen; optionale Gymnasium-Bindung mit adapterdefinierten Räumen, Reward, Reset-/Step-Fähigkeiten und Episodenende prüfen.
- T3.2: JavaScript-/TypeScript-SDK für Browser und Node konsolidieren, Typen aus gemeinsamer Vertragsquelle ableiten.
- T3.3: Replay-/Begleitdatenprüfung zu versions- und herkunftsgebundenen Datensätzen verallgemeinern; Trainingsfreigaben und Ganzpartie-Splits erhalten.
- T3.4: Vorhandenen Trainingsablauf reproduzieren, Modell vor Test einfrieren und Browser-/externe Inferenz vergleichen. WASM/GPU nur nach gemessenem Bedarf ergänzen.

Abhängigkeiten: T1-Daten, T2-Prozessanbindung, getrennte Trainings-/Validierungs-/Prüfepisoden und Python-Umgebung. Abnahme: dokumentierter Trainings- und Evaluationslauf mit Quellen, Splits, Modellversion, Replayprüfung und getrennten Qualitäts-/Latenzmetriken. Bolo-Historie ist Ausgangspunkt, kein erneut zu entwickelndes Trainingssystem. Community: C2 Feedback zur Bot-/Trainingsanleitung, C5 Bot-Aufgaben.

## T4 – Offizielle Unity-Integration

Status: UPM-/C#-Paket und Raster-Szene im Windows-Editor 2022.3.13f1 kompiliert und mit identischem Python-Bot geprüft. Grafische Editor- und Windows-x64-Mono-Player-Abnahme bestanden; lokaler HTTP-WebGL-/IL2CPP-Lauf in Edge ab 0.26.0 und lokaler HTTPS/WSS-Lauf ab 0.31.0 bestanden; natives Windows-IL2CPP-Player ab 0.32.0 abgenommen; ab 0.34.0 HTTPS-Seite auf LAN-Origin mit Loopback-WSS; ab 0.35.0 Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS; Drei-Plattform-Abnahme offen. [Unity-Fachquelle](../../dev/docs/unity.de-DE.src.md).

- T4.1 — erste Umsetzung: UPM-Paket mit C#-Verbindung, Rasterkomponente, Inspector-Profil/Schrittverzögerung, versionierten GUIDs und importierbarer Szene. Unity 2022.3.13f1 auf Windows geprüft; weitere Versionen offen.
- T4.2 — teilweise umgesetzt: seedloses Schrittprofil, bestätigte Episodenresets, Ergebnis und nachspielbares Diagnosejournal. Fristen/Abbruch ohne verspätete Weltänderungen. Headless im Editor geprüft; Live-Modus mit Engine-Uhr ab 0.33.0 geprüft; Ereignisdienst und offizielles Replayformat bleiben offen.
- T4.3 — teilweise umgesetzt: nativer C#-Client zum vorhandenen lokalen Kopplungsdienst mit Einmalticket, ohne neue Prozesshülle. Windows-Editor und Standalone-Windows-x64-Mono-Player geprüft; Web-Brücke ab 0.26.0 mit echtem WASM/IL2CPP unter lokalem HTTP in Edge und ab 0.31.0 unter lokalem HTTPS/WSS geprüft; natives Windows-IL2CPP-Player ab 0.32.0 mit automatisierter Doppel-Episode und unabhängigen Journalen geprüft; ab 0.34.0 fremde LAN-HTTPS-Seiten-Origin zu Loopback-WSS geprüft; weitere Plattformen, öffentliche CA und Safari offen. Remote erst nach T2.5.
- T4.4 — erste Abnahme: echte Raster-Beispielszene, unveränderter dev/pilots/grid/bot.py und identische JSON-Testvektoren. Zweimal acht Aktionen, Reset, Rand, ungültige Aktionen, 40-Schritt-Limit, Replaygleichheit und Abbruch geprüft. Grafische Abnahme 0.25.0: je zwei Editor-/Player-Läufe, vier identische Acht-Aktions-Journale unabhängig geprüft; sichtbarer Stop vor dem Ziel. 0.26.0 ergänzt zwei WebGL-Läufe, Replaydownloads und unabhängige Prüfung derselben acht Aktionen sowie echte Origin-/Ticket-/Widerrufsgegenproben. Interner Anwendungsfall unverändert.

Abhängigkeiten: T0-Profilkonformität, T2-Agent, benötigte SDK-Bindungen aus T3, lizenzierter Engine-/Buildzugang. Abnahme: externer Referenzbot steuert die Beispielaufgabe; Ergebnisse und Replaynachweise sind auswertbar. Acht bestätigte Aktionen im festen Schrittfall, Reset/Abbruch/Fehlerfälle und angebotene optionale Modi prüfen. Native und Web getrennt belegen. Community: C4 Unity-Demo, Installationsanleitung und Integrationsaufgaben.

## T5 – Offizielle Unreal-Integration

Status 18.12.2026: [Unreal-Bindung](../../dev/docs/unreal.de-DE.src.md) im Windows-x64-Editor 5.8.4. 0.27.0 kopflos mit NullRHI, 0.28.0 als sichtbares Editor-Spiel und verpacktes Windows-Spiel, 0.30.0 mit PIE-Mehrfensterbetrieb. [Englischer Einstieg](../../unreal/AIGCF/README.md).

- T5.1 — umgesetzt: UE 5.8, Runtime-/Editor-Module, C++-API, Actor Component, GameInstance-Subsystem und kompilierter Blueprint-Aufruf. Beispielprojekt und Map werden lokal erzeugt und neu geladen.
- T5.2 — erste Abnahme: gemeinsamer Python-Bot und `grid-navigation/1`, zweimal acht Schritte, Reset, parallele Instanzen, Weltwechsel, späte Antwort und zehn negative Kopplungsfälle. Beide Journale unabhängig rekonstruiert und mit vorhandenen Unity-Web-Journalen fachlich verglichen.
- T5.3 — teilweise umgesetzt: sichtbares Editor-Spiel und verpacktes Windows-Spiel mit gerendertem Bild und Diagnoseexport abgenommen. Ab 0.30.0 zusätzlich PIE mit zwei Fenstern unter einem Prozess, getrennten GameInstance-Sitzungen und unabhängig geprüften Journalen. Live-Betrieb mit Engine-Uhr ab 0.33.0 geprüft; offizielle Replaydienste und weitere Plattformen bleiben offen.

Abhängigkeiten: T4-Aufgabenprofil und Referenzbot, T2-Verbindung, Engine-/Buildzugang. Abnahme: derselbe externe Bot steuert Unity und Unreal unverändert ohne Engineabfragen in der KI; nur Adapter und Verbindungskonfiguration wechseln. Ergebnis-/Replayvergleich und Reproduzierbarkeitsgrenzen dokumentieren. Community: C4 Unreal-Vorstellung mit vergleichbarem Beispiel.

## T6 – Veröffentlichung und Ausbau

Status: geplant; bestehende Beta-/Exporttasks sind Ausgangspunkt.

- T6.1: Installationspakete, unterstützte Versionskombinationen und durchgängige CI absichern; saubere Installation, Update, Deinstallation und Rollback je Zielsystem prüfen.
- T6.2: Paketprovenienz und Prüfsummen reproduzierbar nachweisen; Plattformintegrationstests und Konformitätsberichte vorbereiten. Signierung/Notarisierung und Distributionswege gezielt entscheiden.
- T6.3: Firefox, weitere Architekturen und zusätzliche Engineadapter nach Bedarf ergänzen; C-ABI für DLL/dylib/so erst anhand konkreter Anforderungen bewerten.
- T6.4: Erste öffentliche KI-Challenge mit C5 vorbereiten; Kurs-, Ranglisten-, Replay- und Mehrspielerbausteine nutzen, Betrieb/Identität nicht als vorhandene Plattform ausgeben.

Abhängigkeiten: jeweilige Teilabnahmen T1–T5, CI-Systeme, Lizenz-/Vertriebsprüfung und ausdrückliche Veröffentlichungsfreigabe. Abnahme: reproduzierbare Pakete, nachvollziehbare Installation, funktionierende Beispiele und dokumentierte Grenzen. Nutzbare Teilstände dürfen schon vorher als solche vorgestellt werden; T6 ist kein Werbestartzwang.

## Eingabeprofile – ergänzender Arbeitsbereich

Am 17.12.2026 in 0.21.0 lokal umgesetzt: gemeinsame Begrenzungsbausteine und Presets, spieldefinierte Parameter, Replay-Profilbindung und Offline-Kandidaten. Oxyd 1.23.0 bindet Maus- und Tastengrenzen in lokale KI sowie Challenge ein; Spielphysik unverändert. [Konzept](../../dev/docs/input-profiles.de-DE.src.md).

- E1 — umgesetzt: natürliche Mausimpulse und getrennte Tastenbudgets in Oxyd, UI-Presets, Hostkonfiguration, reproduzierbare Replays und unveränderte historische Archivdaten.
- E2 — teilweise: lokaler Sichtvergleich für supernatural/natural/strongly_limited mit neun verifizierten Oxyd-Replays vorbereitet. Nutzerauftrag setzt bisheriges strongly_limited ab Oxyd 1.24.0 als natural in Profil 2; übrige Stufen neu skaliert, Profil 1 bleibt replayfähig. Solosteuerung lokal auf das unveränderte Profil abgestimmt: 28/28 erste Landschaften über vier Varianten und sieben Seeds, 84 Vergleichsaufzeichnungen geprüft. Weitere Landschaften und kooperative Navigation bleiben offen. Startwerte sind keine menschlichen Messgrenzen.
- E3 — teilweise: lokale Replayauswertung liefert Kandidaten für Maus, Stick, Rad und Tasten. Datenqualität, getrennte Quellen, unabhängige Validierung und Touchkalibrierung stehen aus; keine Kandidaten automatisch übernehmen.
- E4 — offen: konkrete Profile für Bolo/weitere Spiele und Bindungen für tatsächlich unterstützte Stick-, Rad-, Touch-, Druck-/Neigungskanäle. Keine pauschale Übertragung der Oxyd-Werte.

## Begleitende Pflege und offene Arbeit

- Chrome-Store-Abnahme und ungeklärte Stopps gemäß [KNOWN_ISSUES.md](KNOWN_ISSUES.md) weiterführen; Storestatus neu prüfen, historische Sichtung nicht als Freigabe behandeln. Keine automatische Wiederaufnahme nach Pause.
- Ballrettung und Hindernisvermeidung anhand frischer Seeds, verifizierter Ziele und eingefrorener Auswahl verbessern; keine versprochene Modellüberlegenheit.
- Paketvertrieb jenseits lokaler Checkouts, universelle Datenprofile, Trainingsrechte, Gerätebudgets und konkrete Engine-/CI-Versionen vor den jeweiligen Phasen entscheiden.
- Weitere Spielintegration und personenbezogene Abstimmung nur im internen Konzept konkretisieren. Noch keine bestätigte Zusage eines externen Projekts.
- Umfangreichere Oxyd-Classics-Agentenintegration und kooperative Partner bleiben spätere Adapterarbeit auf vorhandenem Mehrspielerkern.
- Reinforcement Learning, Online-Lernen, ein projektübergreifender Gedächtnisstandard und µGulp AI Context Synchronization bleiben spätere Ideen. Kein Implementierungsauftrag dafür.

## Nächster konkret umsetzbarer Schritt

0.35.1 (`0172c6e`) behebt macOS-/WebKit-Befunde zu 0.35.0. 0.35.0 (Playwright Firefox), 0.34.0 (LAN-HTTPS-Seite zu Loopback-WSS), 0.33.0 (Live-Modus), 0.32.0 (natives Windows-IL2CPP) und 0.31.0 (lokales Unity-Web HTTPS/WSS) sind abgenommen. T4/T5: Safari und weitere Plattformen gesondert. Nachtrag 24.12.2026: Externer Safari-/macOS-ARM64-Nachtest und Bolo-Prozesslauf für 0.35.1 liegen vor (siehe HANDOVER); keine pauschale Abnahme für weitere Fassungen oder Geräte. Linux-Installationspaket, Signierung und CI folgen mit T6. Geplante Modi/Plattformen nicht als abgenommen bezeichnen.

Öffentliche HTTPS-Zertifikate/CDN, allgemeine Teilnehmer-/Ergebnis-/Replaydienste für neue Profile und Remote bleiben gesonderte Abnahmen. C2-Unterlagen bleiben vorbereitet; externe Kontakte und Veröffentlichung benötigen weiterhin den jeweiligen Auftrag.


## P1 · Ergänzung zu T0/T1: unabhängige native Verifikation (geplant, 21.12.2026)

Bestehende Adapter, Prozesskanäle und Replays wiederverwenden. Eigenes versioniertes Verifikationsprofil für Aktionsliste, Tick, Seed, Status und kanonischen Zustandsdigest abstimmen. Abhängigkeit: portabler Spielkernel, JS/.NET/C++-Runner und gemeinsamer Zustandsvertrag. Abnahme: zwei Wiederholungen je Adapter stimmen überein; absichtlich abweichender Zustand meldet ersten Tick und Feld. Ohne µGulp ausführbar; vorhandene Gate-/Sessionrechte bleiben wirksam. Risiko: unterschiedliche Float-/Identitätsserialisierung; keine Gleichwertigkeit allein aus gleichem Endscore ableiten.

## Snapshot/Restore: Befund und offener Ausbau (22.12.2026)

[Codepruefung](SNAPSHOT_RESTORE.md): bestehendes predict rekonstruiert vom Anfang; Pilot-Klon und Monitorzustand sind kein allgemeiner Spielsnapshot. scan und regions bleiben vorerst im Adapter (Nutzerentscheidung). Optionalen gemeinsamen Snapshot-/Restore-Vertrag erst mit vollstaendiger Adapterserialisierung, Eingabefilterzustand, Gate-/Budgetregeln und Replay-Praefixbindung spezifizieren und unabhaengig testen. Dies ist ein Vorschlag, noch keine implementierte Funktion oder freigegebene API.

## Situationsaustausch: konkreter Entwurf (22.12.2026)

[Pflegequelle](../../dev/docs/situations.de-DE.src.md): `aigcf-situation/1-draft.1` um unveränderte Replay-0.2.0-Daten. Ziel über Versuch, Takt und observe-Logindex; Datei- und Beobachtungsprüfsummen getrennt; Inline-/Datei-/HTTPS-Quellen; Abbild optional und ohne neue Rechte. Drei Rotationsbeispiele einschließlich Reset und Manipulationsgegenproben lokal geprüft. Ab 0.36.0 begrenzter Validator und expliziter lokaler Dateiimport implementiert; Integration mit unabhängigem Rotationsadapter geprüft. Nächste Schritte: Format abstimmen, kontrolliertes Zielnachspielen als Hostablauf ergänzen, danach optional HTTPS und Restore mit Cache-unabhängigem verify. Keine Freigabe für Ranglisten, Echtzeit oder Mehrspieler.
