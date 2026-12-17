# Verbindliche Entwicklungs- und Community-Roadmap

Stand: 17.12.2026. Quelle: Entwicklungs- und Community-Aufträge dieses Datums; Bestandsbasis `7d2c2ac`, AIGCF 0.18.0. **Planung**, keine Zeit-, Aufwands- oder Veröffentlichungszusage. Maßgeblich sind [Integrationskonzept](INTEGRATION_CONCEPT.md), [Architektur](ARCHITECTURE.md) und [Entscheidungen](DECISIONS.md). Aufgabenkennungen hier sind lokale Planungseinträge, keine extern angelegten Issues.

Die technischen Phasen T0–T6 und der eigenständige Arbeitsbereich [Öffentlichkeitsarbeit und Community](COMMUNITY_PLAN.md) laufen verzahnt. C1–C3 können vor Unity und Unreal beginnen. Öffentliche Aussagen richten sich nach tatsächlich demonstrierbaren und nutzbaren Ergebnissen. Abnahmen benötigen Datum, Version, Umgebung und Auslassungen; vorhandener Code allein schließt keine Phase ab.

## T0 – Bestand und Architektur

Status: Bestandsaufnahme und Zielkonzept dokumentiert; maschinenprüfbarer Erweiterungsvertrag offen.

- T0.1: Module, Profile, Plattformgrenzen und Überlappungen erfassen — im Integrationskonzept erledigt; keine Neuentwicklung bestehender Funktionen.
- T0.2: Gemeinsame Codebasis, Plattformmatrix und Engine-Pakete festlegen — als Zielarchitektur beschlossen, nicht implementiert.
- T0.3: Fachlichen Protokollentwurf in konkrete Schemas und Konformitätsvektoren überführen: Versions-/Fähigkeitenaushandlung, Vektoren/optionaler Seed, Episoden, Teilnehmer, Zeitautorität und Wiederverbindung. Bestehende 0.2.0-Fälle unverändert mitprüfen.
- T0.4: Prozesskanal, authentifizierte Browserkopplung und opt-in Remote-Grenze spezifizieren; keine bestehenden Loopback-Schutzprüfungen lockern.

Abhängigkeiten: aktuelles Register und Fachquellen; berechtigter privater Kontext nur für dessen eigenen Anwendungsfall. Abnahme: nachvollziehbarer Ist-/Soll-Vergleich und abgestimmter Protokollentwurf mit positiven/negativen Vertragsfällen. Die Dokumentation liefert den fachlichen Entwurf; Schemaabnahme und technische Konformität stehen aus.

## T1 – Bolo 1986 als vollständige Referenz

Status: BrowserAgent, Bolo-Regelbot, Replay-/Lernwerkzeuge vorhanden. T1.2/T1.3 am 17.12.2026 lokal mit Entwicklungsstand 0.19.0 umgesetzt; externe Verteilung/Erstinstallation und vollständige Browser-/SDK-Konsolidierung offen.

- T1.1: Browser-SDK und Adapter konsolidieren; vorhandenen kleinen Worker-Regelbot und Start/Pause/Stop verwenden.
- T1.2 — lokal umgesetzt: `npm run example:bolo` bündelt zwei frische Sitzungen, Beobachtungen/Aktionen, Ergebnis, Originalreplayexport, Verifikation und Vergleich ohne Wandzeit. Eigenen Dienst und Python-Prozess danach schließen. Nachweis: 323 Ticks, 81 Entscheidungen, gelöster bekannter Referenzfall; auch in frisch installierter lokaler Kopie mit identischer Enginekennung.
- T1.3 — lokal umgesetzt: Python-Port des bestehenden `tracking-1` über unveränderten REST-Client; 240 Aktionsfälle gegen JavaScript geprüft. [Englischer Schnellstart](../../dev/docs/bolo-quickstart.en-US.md) beschreibt Voraussetzungen, Grenzen und erneute Replayprüfung. Allgemeine Prozessanbindung aus T2 bleibt offen.
- T1.4 — lokal vorbereitet in 0.20.0: getrennte versionierte AIGCF-/Bolo-Testpakete mit Hashinventar und [englischer Installationsanleitung](../../dev/docs/tester-install.en-US.md). Installation mit leerem npm-Cache außerhalb beider Quellprojekte geprüft; [Checkliste und Abnahmekriterien](../../dev/docs/tester-checklist.en-US.md) sowie [Rückmeldevorlage](../../dev/docs/tester-feedback.en-US.md) am 17.12.2026 separat vorbereitet. Tatsächliche Weitergabe und unabhängige Erstinstallation bleiben offen.

Abhängigkeiten: Bolo-Adapter und lokale Spiel-/Browserwerkzeuge; neue Profilfunktionen nur nach T0. Abnahme: automatisierter vollständiger Lauf mit auswertbarem Ergebnis und verifiziertem Replay, dokumentiertem Start/Stop und ausgeführten Testfällen. Community: C1 Demo, Video und englischer Schnellstart, danach C2 externe Prüfung.

## T2 – Lokaler Agent und externe KI

Status: Windows-Bolo-Native-Beta teilweise wiederverwendbar, allgemeiner Agent geplant.

- T2.1: Prozess-Supervisor und CLI aus vorhandener Node-Basis entwickeln; stdin/stdout-Protokoll, stderr-Diagnose, Zeitlimits, Absturz/EOF und kontrollierte Beendigung implementieren.
- T2.2: Freigegebene lokale Programme, Kopplung, Origin-Prüfung, Sitzungsisolation und gemeinsamen Stoppschalter umsetzen; keine Programmauswahl durch Webseiten.
- T2.3: Python-Beispielbot und Browser verbinden; Chrome Native Messaging kompatibel einordnen, direkte native Verbindung unabhängig von Chrome anbieten.
- T2.4: Windows x64, macOS ARM64 und Linux x64 als automatisierte Build-/Testmatrix beginnen; Laufzeitprovenienz, Lizenzen und Installation prüfen.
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

Status: geplant, keine Engine-Integration implementiert.

- T4.1: Unterstützte Unity-Version und Paketstruktur festlegen; installierbares C#-Paket, Komponenten und Inspector-Konfiguration erstellen.
- T4.2: Gemeinsamen Vertrag für Live-Betrieb, Episoden, Ereignisse, Ergebnisse, Replay und Diagnose anbinden; optionale kontrollierte Schritte und Betrieb ohne Darstellung separat prüfen.
- T4.3: Native Direktverbindung und Unity-Web-Brücke mit eigener Transport-/Fähigkeitsmatrix prüfen. Remote-Nutzung erst nach T2.5-Abnahme anbieten.
- T4.4: Gemeinsame Rasterreferenz aus dem Konzept als unabhängige Beispielszene und externen Python-Bot umsetzen. Internen Anwendungsfall vorbereiten, ohne dessen Quellen oder Änderungen vorauszusetzen.

Abhängigkeiten: T0-Profilkonformität, T2-Agent, benötigte SDK-Bindungen aus T3, lizenzierter Engine-/Buildzugang. Abnahme: externer Referenzbot steuert die Beispielaufgabe; Ergebnisse und Replaynachweise sind auswertbar. Acht bestätigte Aktionen im festen Schrittfall, Reset/Abbruch/Fehlerfälle und angebotene optionale Modi prüfen. Native und Web getrennt belegen. Community: C4 Unity-Demo, Installationsanleitung und Integrationsaufgaben.

## T5 – Offizielle Unreal-Integration

Status: geplant, kein Plugin implementiert.

- T5.1: Unterstützte Unreal-Version und Pluginstruktur festlegen; C++-API, Blueprints, Actor Components und Sitzungs-Subsystem entwickeln.
- T5.2: Dieselbe Rasteraufgabe und dasselbe versionierte Profil wie T4 umsetzen; Enginezugriff, Weltwechsel und parallele Sitzungen adapterintern lösen.
- T5.3: Live-Betrieb und optionale Schritt-/darstellungsfreie Modi, Replay und Diagnose anhand derselben Konformitätsfälle prüfen; Beispielprojekt und Anleitung liefern.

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
- E2 — teilweise: lokaler Sichtvergleich für supernatural/natural/strongly_limited mit neun verifizierten Oxyd-Replays vorbereitet. Nutzerauftrag setzt bisheriges strongly_limited ab Oxyd 1.24.0 als natural in Profil 2; übrige Stufen neu skaliert, Profil 1 bleibt replayfähig. Längere Versuche und Strategieanpassungen bleiben offen. Startwerte sind keine menschlichen Messgrenzen.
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

Für C2 sind Testauftrag, englische Checkliste A1–A8, Entscheidungskriterien und Rückmeldevorlage lokal vorbereitet, gebunden an den unveränderten 0.20.0-Paketsatz. Nächster Schritt nach gesondertem Kontakt-/Versandauftrag: unabhängige Testperson und privaten Rückmeldeweg festlegen, den festgelegten Satz mit Begleitunterlagen übergeben und den ersten Windows-x64-Versuch dokumentieren. Hilfe und Wiederholungen getrennt erfassen; nur ein tatsächlich selbstständiger, belegter Versuch schließt diese Erstinstallationsabnahme. Browserdemo und Python-Nachweis für C1 zusammenführen; Video-Drehbuch bleibt offen. Vor T2 zusätzlich T0.3/T0.4 konkretisieren. Noch keine Kontaktaufnahme oder Veröffentlichung.
