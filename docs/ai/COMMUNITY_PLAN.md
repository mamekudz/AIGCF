# Öffentlichkeitsarbeit und Community-Aufbau

Stand: 17.12.2026. Status: **Planung**, Quelle: Community-Auftrag vom 17.12.2026. Eigenständiger Arbeitsbereich der [Roadmap](ROADMAP.md), verzahnt mit [Integrationskonzept](INTEGRATION_CONCEPT.md). C1–C5 sind Aufgaben im Repository, keine extern angelegten Issues. Dieser Auftrag autorisiert Dokumentation, keine Veröffentlichung, Ansprache, Kanaleröffnung oder Kontaktaufnahme.

## Positionierung und Zielgruppen

Vorläufige Leitidee: „Mach dein Spiel zur KI-Challenge – mit deiner eigenen KI, lokal oder im Browser.“ Vor öffentlicher Verwendung mit einem nutzbaren Beispiel abgleichen und eine englische Fassung redaktionell vorbereiten. Keine universelle Spielkompatibilität aus dem Leitgedanken ableiten.

| Zielgruppe | Nutzen und Einstieg |
| --- | --- |
| Spieleentwickler | Eigenes Spiel mit überschaubarem Aufwand anbinden; unabhängiges Adapterbeispiel, Vertrag und tatsächliche Grenzen zeigen |
| KI-Entwickler | Eigene Agenten testen, trainieren und vergleichen; Beispielbot, Replay und reproduzierbare Auswertung anbieten |
| Spieler | Bots ausprobieren; kooperatives Zusammenspiel erst bewerben, wenn für das jeweilige Spiel verfügbar und geprüft |

Frühe Nutzergewinnung beginnt mit Bolo und externen Bots. Unity und Unreal sind keine Voraussetzung. Jede öffentliche Aussage unterscheidet verfügbar, experimentell und geplant und nennt passende Versionen. Keine vertraulichen Angaben zu unveröffentlichten Spielen übernehmen. Namen, Beiträge, Zitate und Projekte Dritter erst nach Abstimmung verwenden; personenbezogene Abstimmungsdetails bleiben privat.

## C1 – Vorführbare Referenz

Status: teilweise lokal umgesetzt am 17.12.2026. Bolo-/Python-Referenzlauf und [englischer Schnellstart](../../dev/docs/bolo-quickstart.en-US.md) vorhanden. In 0.20.0 zusätzlich getrennte AIGCF-/Bolo-Pakete und [Installationsweg](../../dev/docs/tester-install.en-US.md) lokal geprüft. Tatsächlicher Bezug durch Außenstehende, unabhängige Erstinstallation und Kommunikations-/Videopaket nicht abgenommen.

- C1.1: Mit T1 einen einfach startbaren Bolo-Lauf samt kleiner Browser-KI, Python-Beispielbot, Ergebnis und nachvollziehbarer Replay-Auswertung bündeln. Bestehende Bots und Tests verwenden.
- C1.2: Verständliche englische Projektbeschreibung und Schnellstart vorbereiten, Deutsch ergänzend. Bestehende README und Produkt-Pflegequellen gemäß AGENTS.md gezielt ergänzen; keine parallele Inhaltsquelle. Übersetzungen erst nach tatsächlicher Erstellung und Prüfung als erledigt kennzeichnen.
- C1.3: Voraussetzungen, Installation, erster Lauf, erwartete Ausgabe, Stoppen, häufige Fehler und Versionsgrenzen durchgängig erklären. Kein Wissen aus Chats oder privaten Checkouts voraussetzen.
- C1.4: Kurzes Demonstrationsvideo vorbereiten: Start, Bot-Aktion, Ergebnis, Replay und nächste Schritte zeigen; Skript, Rechte-/Datenschutzprüfung und reproduzierbaren Demoablauf vor Aufnahme festlegen.

Technische Voraussetzungen: T1-Referenzlauf, nutzbarer Bezug von Bolo/Framework und Python-Client; T2 ist für den ersten REST-Bot nicht erforderlich. Abnahme: Ein Außenstehender startet das Beispiel ausschließlich anhand der Anleitung selbst und erhält ein nachvollziehbares Ergebnis. Umgebung, Version, Hilfestellung und Hindernisse dokumentieren; Demo/Video entsprechen diesem Stand. Ohne tatsächlichen externen Versuch bleibt das Kriterium offen.

## C2 – Erste externe Tester

Status: Testunterlagen am 17.12.2026 lokal vorbereitet, noch keine Tester für diesen Arbeitsbereich kontaktiert. [Englische Checkliste](../../dev/docs/tester-checklist.en-US.md) und [Rückmeldevorlage](../../dev/docs/tester-feedback.en-US.md) binden A1–A8 an den unveränderten Paketsatz 0.20.0 / `730f77a6901e4ee0`. Unabhängige Erstinstallation, betreuter Erfolg und offene Abnahme werden getrennt erfasst. Windows x64 ist das erste geplante Abnahmeziel; macOS/Linux bleiben separate explorative Versuche.

- C2.1: Kleine Gruppe aus Spieleentwicklern und KI-Interessierten für eine spätere ausdrücklich freigegebene Ansprache auswählen; Testauftrag und Feedbackfragen sind in den verlinkten Unterlagen vorbereitet; Auswahl und Ansprache bleiben offen.
- C2.2 — Prüfplan vorbereitet, Durchführung offen: Installation, Verständlichkeit, erster Botlauf, Ergebnis-/Replayverständnis und Fehlerbehandlung strukturiert prüfen lassen. Version, Betriebssystem, erwartetes/tatsächliches Verhalten und reproduzierbare Schritte erfassen; keine Zugangsdaten sammeln.
- C2.3: Issue-Vorlagen für Fehler, Integrationsfragen und Wünsche vorbereiten. Pflichtangaben kurz halten, vertrauliche Logs und personenbezogene Daten ausschließen. Vorlagen sind durch diesen Plan noch nicht implementiert.
- C2.4: Möglichen zweiten Anwendungsfall nach privater Abstimmung bewerten; keine öffentliche Projektzusage oder Namensnennung ohne Freigabe. Interne Kandidatenpflege getrennt halten.
- C2.5: Rückmeldungen priorisieren, wesentliche Einstiegshürden mit T1/T2 beheben und Wiederholungstests dokumentieren. Feedback ist keine Zustimmung zur Veröffentlichung persönlicher Zitate.

Technische Voraussetzungen: C1-Paket und Anleitung, klarer Feedbackweg, reproduzierbarer Build; keine Unity-/Unreal-Installation nötig. Abnahme: externe Rückmeldungen dokumentiert, wesentliche Einstiegshürden behoben und erneut geprüft. Ausstehende Probleme bleiben sichtbar. Keine beliebige Mindestgruppengröße als Erfolgsgarantie festlegen.

## C3 – Öffentliche Vorstellung vorbereiten

Status: geplant; aktuelle Communities und Regeln sind noch zu recherchieren.

- C3.1: Website beziehungsweise Landingpage und Repository aufeinander abstimmen: dieselbe Positionierung, Versionslage und Fähigkeiten; bestehende Seiten zuerst inventarisieren.
- C3.2: Funktionierende Links zu Demo, Video, Schnellstart, Lizenz, Fehler-/Frageweg und konkreten Mitmachaufgaben bereitstellen. Links aus frischer Browsersitzung prüfen.
- C3.3: Entwickler-, Spiele- und Reinforcement-Learning-Communities recherchieren; Zielgruppe, aktuelle Eigenwerbungsregeln, Formate und Moderationsanforderungen erfassen. Recherche ist keine Kontaktfreigabe.
- C3.4: Zielgruppenspezifische Entwürfe mit Nutzen und ehrlichem Status erstellen; verfügbare Beispiele vor geplanten Integrationen zeigen. Keine bezahlte Werbung als Voraussetzung.
- C3.5: Freigabepaket mit Beitragstexten, Medien, Zielorten, Regelprüfung, Rechten und geprüften Links vorbereiten. Veröffentlichung gesondert autorisieren lassen.

Technische Voraussetzungen: C1-Abnahme, C2-Feedback, stabile erreichbare Artefakte. Abnahme: vollständige überprüfbare Vorstellung mit funktionierenden Links und Beispielen liegt zur Freigabe bereit. Freigabereife bedeutet weder veröffentlicht noch bereits gewonnene Nutzer.

## C4 – Weitere Veröffentlichungsanlässe

Status: geplant; jeder Anlass durchläuft die Link-, Rechte- und Statusprüfung aus C3.

| Aufgabe / Anlass | Technische Voraussetzung | Vorzubereitender Nachweis und Abnahme |
| --- | --- | --- |
| C4.1 Lokaler Agent | T2 auf Windows x64, macOS ARM64, Linux x64 abgenommen | Derselbe Botlauf, kurze Installation je geprüftem Ziel, Kopplung/Stoppen und Nutzen |
| C4.2 Erste Unity-Integration | T4 abgenommen | Beispielszene, externer Bot, Installationsanleitung; Native-/Web-Grenzen sichtbar |
| C4.3 Erste Unreal-Integration | T5 abgenommen | Beispielprojekt und derselbe Bot; Blueprint-/C++-Einstieg und Vergleich mit Unity |
| C4.4 Weitere Spiele/Adapter | Konformitätsprüfung und Zustimmung der Projektverantwortlichen | Spielablauf, kurze Adapteranleitung, Rechte und tatsächlich unterstützte Fähigkeiten |
| C4.5 Erste öffentliche KI-Challenge | T6.4 und C5-Regeln/Betrieb geklärt | Startbare Aufgabe, Beispielbot, Regeln, Replayprüfung und reproduzierbare Auswertung |

Jeder Anlass braucht ein Beispiel, eine kurze Anleitung und nachvollziehbaren Nutzen. Geplante Plattformen, Reset, Determinismus oder Zusammenarbeit niemals als verfügbar bewerben. Bei Teilfreigaben den geprüften Umfang nennen; keine festen Veröffentlichungstermine erfinden.

## C5 – Dauerhafter Community-Aufbau

Status: geplant; CONTRIBUTING und Lizenzquellen vorhanden.

- C5.1: [CONTRIBUTING](../../CONTRIBUTING.md), [LICENSE](../../LICENSE), [RIGHTS](../../RIGHTS.md) und [Dritthinweise](../../THIRD_PARTY_NOTICES.md) auf verständliche Einstiegswege prüfen. Keine pauschale Open-Source-Lizenz versprechen. Kleine Aufgaben mit Voraussetzungen und Abnahme aus T1–T6 ableiten.
- C5.2: Zentralen Frage-/Austauschort festlegen; vorhandene Repository-Issues zuerst als Kandidat prüfen, zusätzliche Foren/Chats nur bei Bedarf. Zuständigkeit und private Problemwege vor Öffnung festlegen.
- C5.3: Beispielbots, Adapter und Erfahrungsberichte durch Einreichungs-/Prüfwege ermöglichen; Herkunft, Rechte, Tests und Zustimmung zu öffentlicher Nennung erfassen. Keine Beiträge Dritter behaupten.
- C5.4: Kleine Challenges vorbereiten: Aufgabe, erlaubte Beobachtungen, Ressourcenbudgets, Abbruchregeln, Teilnehmerrechte, Versionen, Seeds/Splits, Replayprüfung und Wertung dokumentieren. Gleiche Bedingungen wiederholbar prüfen; nichtdeterministische Profile gesondert bewerten.
- C5.5: Betreuung anhand tatsächlicher Fragen messen; Verantwortliche, Triage, Moderation, Missbrauchsmeldung, Infrastrukturkosten und Wartung vor laufendem Betrieb klären. Keine unbelegten Reaktionszeiten oder kostenfreien Dauerbetrieb zusagen.

Technische Voraussetzungen: nutzbarer Einstieg, sicherer Ausführungspfad, gepflegte Verträge und Aufgaben, für Challenges Auswertung und Betriebsfreigabe. Abnahme: zentraler Weg und Zuständigkeit dokumentiert, prüfbare Einstiegsaufgaben vorhanden, Einreichung und Challengeablauf im Probelauf getestet. Dauerpflege regelmäßig anhand tatsächlicher Nutzung bewerten.

## Erfolgsmessung und Pflege

Keine Wachstumsversprechen. Ausgangswerte zunächst erheben; fehlende Werte als „noch nicht erhoben“, nicht als Nullerfolg melden. Pro Betrachtungszeitraum Version, Messmethode und notwendige Einwilligung festhalten. Keine personenbezogene Telemetrie als Voraussetzung.

| Kennzahl | Arbeitsdefinition / Bezug |
| --- | --- |
| Erfolgreiche externe Erstinstallationen | Erstmaliger vollständiger Beispielstart mit Ergebnis; Hilfestellung und Fehlschläge separat, C1/C2 |
| Aktive Tester | Im Zeitraum tatsächlich getestete Version oder verwertbare Rückmeldung; Kontakte allein zählen nicht, C2 |
| Angebundene Spiele | Spiel mit nachgewiesenem Adapterlauf und Profil; Kandidaten ausschließen, T1/T4/T5/C4 |
| Beigesteuerte Bots/Adapter | Eingereichte, geprüfte und nutzbare Beiträge; Entwürfe separat, C5 |
| Wiederkehrende Teilnehmer | Erneute Teilnahme an getrennten Tests/Challenges, datensparsam und nur mit berechtigter Zuordnung, C5 |

Installations-/API-Feedback fließt mit Beleg und Priorität in technische Aufgaben zurück. Öffentlich nur freigegebene aggregierte Ergebnisse. Kandidaten, Kontaktdaten und persönliche Kommunikation bleiben privat.

Nächster vorbereitbarer Schritt: getrennten Paketsatz und späteren Bezugskanal prüfen und freigeben lassen, Browserdemo und Python-Ergebnisse zusammenführen sowie Video-Drehbuch und externen Erstinstallationstest vorbereiten. Die Installationsdateien sind lokal vorhanden, noch nicht verteilt. Kontaktaufnahme und Veröffentlichung erst im dafür erteilten Auftrag.
