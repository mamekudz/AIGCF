# Projektkontext

## Fakten und Herkunft

AIGCF bedeutet **AI Game Challenge Framework**, belegt durch die bei Einrichtung geprüfte Repositorybeschreibung. Am 16.12.2026 als eigenständiges Projekt aufgebaut, um gemeinsame AI-Challenge-Funktionen aus OxydClassics zu extrahieren. Git beginnt mit `73f7d93` (Stand 0.2.0); Zwischenstände wurden teilweise gemeinsam eingecheckt. Release-Zeitpunkte sind keine Nachweise getrennter Veröffentlichungen jeder Zwischenversion.

Ziel ist eine gemeinsame Grundlage für Entwicklung, Steuerung, Prüfung und Bewertung von Spielagenten: Sitzungen, Fähigkeiten, Beobachtungen/Aktionen, Replays, reproduzierbare Vergleiche und Training. Bestehende Spiele müssen weiter funktionieren. Physik, Darstellung, Assets, Spielregeln und Hostbetrieb bleiben bei den Spielen.

## Projektbeziehungen

| Projekt | Belegte Beziehung / Grenze |
| --- | --- |
| Oxyd Classics | Migrationsquelle; gemeinsame Kern-, Transport-, Timing-, Python-, Auswertungs- und Mehrspielerbausteine übernommen. Spieladapter, Serverbetrieb und komplexe Spiel-/Agentenlogik verbleiben im Host. |
| Bolo 1986 | Erster praktischer Referenzpilot für Browseragent, Replay-Auswertung, Offline-Training und Native Messaging. Lokale npm-Abhängigkeit, reproduzierbarer Browserexport und öffentliche Spielseite. |
| Spacola | Quelle projektübergreifender Entwicklungs-/µGulp-Konventionen. Keine AIGCF-Spielintegration durch die hier geprüften Quellen belegt. |
| Stone Cube | Vom Entwickler als relevantes Projekt genannt. Lokaler Projektordner vorhanden; konkrete AIGCF-Anforderungen, Adapter oder verbindliche Integrationsplanung sind nicht belegt. Keine unveröffentlichten Spieldetails übernehmen. |
| µGulp | Bestehende Build-/Taskinfrastruktur und i18x-Referenz; kein Ersatzframework bauen. |

[Öffentlicher Bolo-Pilot](https://mamekudz.github.io/Bolo-Orignal-1986/) · [AIGCF-Repository](https://github.com/mamekudz/AIGCF)

## Strategische Anforderungen

Engine, Agentenlaufzeit und Transport trennen. Agent und Spiel sollen im gleichen Prozess, getrennt lokal oder auf unterschiedlichen Rechnern arbeiten können. Der fachliche Kern setzt weder Browser/DOM noch Chrome, JavaScript oder WASM voraus; die heutige Referenzimplementierung verwendet teilweise Node. Unterschiedliche Zeitmodelle, Simulationsraten und Fähigkeitsprofile ausdrücklich behandeln. Seit 17.12.2026 sind Windows, macOS und Linux gleichberechtigte Ziele sowie offizielle Unity-/Unreal-Integrationen verbindlich geplant; der damalige Konzeptauftrag umfasste noch keine Implementierung. Inzwischen sind Prozess-/Profil-/Browsergrundlagen und ab 0.24.0 die erste Unity-C#-/Rasterbindung lokal umgesetzt, ab 0.25.0 auch grafisch im Editor und Windows-x64-Mono-Player sowie ab 0.26.0 als lokaler HTTP-WebGL-/IL2CPP-Lauf in Edge geprüft; tatsächliche Abnahmen und offene Plattformen stehen in der Roadmap. Siehe [Integrationskonzept](INTEGRATION_CONCEPT.md). Öffentlichkeitsarbeit beginnt bereits mit nutzbaren Bolo-Beispielen gemäß [Community-Plan](COMMUNITY_PLAN.md).

Bolo ist Pilot, keine allgemeine Spezifikation aller Spiele. Lokale Browser-KI bleibt ohne Erweiterung nutzbar. Die Erweiterung beschreibt allgemein Spiele mit AIGCF-Anbindung, unterstützt gegenwärtig jedoch nur die freigegebenen Bolo-Seiten. Regelbot und gelerntes Modell bleiben unterscheidbar. Aktuelle Inferenz läuft auf der CPU; Lernen erfolgt offline, nicht während einer Partie.

## Wissen und Grenzen

Initial ausgewertet: zugänglicher Verlauf dieses Chats, bisherige CLAUDE.md, Git-Historie bis `0c95a48`, öffentliche Fachquellen, Quellmodule/Exporte, Release- und Modellmetadaten, lokale Paketmanifeste von Bolo/Oxyd sowie vorhandenes internes Konzept. Private Konzeptinhalte bleiben an ihrer bestehenden privaten Quelle; öffentlich werden nur bereits öffentlich belegte Architekturgrenzen beschrieben.

GitHub-Suche `repo:mamekudz/AIGCF` am 17.12.2026 lieferte keine Issues oder Pull Requests; daher keine erfundenen Ticketverweise. Andere Chats, persönliche anbieterspezifische Memory-Speicher und vollständige frühere Werkzeugprotokolle sind nicht verfügbar. Im Chat angeforderte Arbeiten sind ohne weiteren Nachweis keine abgeschlossenen Arbeiten. Keine bestätigte Aussage zur Annahme privater Mitarbeitereinladungen.

Projektcode ist öffentlich einsehbar, aber nicht pauschal Open Source: [LICENSE](../../LICENSE), [RIGHTS.md](../../RIGHTS.md), [CONTRIBUTING.md](../../CONTRIBUTING.md) und [TDM_POLICY.md](../../TDM_POLICY.md) bleiben maßgeblich. Eine Trainingsfreigabe für fremde Replays folgt nicht aus ihrer technischen Lesbarkeit.

Noch offene Ideen und Prioritäten stehen ausschließlich in [ROADMAP.md](ROADMAP.md).
