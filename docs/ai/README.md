# Anbieterunabhängiges Projektgedächtnis

Maßgeblich sind versionierte Projektdateien, überprüfbarer Code und Tests. Chat und persönliche KI-Memory sind keine Voraussetzung. Stand der initialen Zusammenführung: 17.12.2026, ausgehend von Commit `0c95a48`.

## Schnellstart

Zuerst [AGENTS.md](../../AGENTS.md), dann [HANDOVER.md](HANDOVER.md). Danach nach Aufgabe auswählen:

| Datei | Zuständigkeit / lesen bei |
| --- | --- |
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Zweck, Herkunft, Beziehungen, Wissensgrenzen; neues Projektverständnis |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Implementierungsstatus, Komponenten und Datenflüsse; Codeänderungen |
| [INTEGRATION_CONCEPT.md](INTEGRATION_CONCEPT.md) | Verbindliche Zielarchitektur, Plattformen, offizielles Unity-/Unreal-Ziel und gemeinsamer Vertrag; Planung von Integrationen |
| [COMMUNITY_PLAN.md](COMMUNITY_PLAN.md) | Geplante Öffentlichkeitsarbeit, externe Tests, Community und technische Veröffentlichungsanlässe |
| [DECISIONS.md](DECISIONS.md) | Warum, Alternativen und Folgen; Architekturänderungen |
| [CONVENTIONS.md](CONVENTIONS.md) | Navigation zu verbindlichen Regeln und Werkzeugabläufen |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | Fehler, Einschränkungen, Evidenz; Diagnose und Abnahme |
| [LESSONS_LEARNED.md](LESSONS_LEARNED.md) | Ursachen und Regressionen; ähnliche Fehler vermeiden |
| [ROADMAP.md](ROADMAP.md) | Prioritäten, Abhängigkeiten und ausdrücklich nicht umgesetzte Ideen |
| [HANDOVER.md](HANDOVER.md) | Kompakter aktueller Arbeitsstand; jede Aufgabe |

Nicht alle Fachquellen bei jeder Aufgabe laden. Architektur verlinkt auf die vorhandenen Pflegequellen; dort bleiben API-Verträge, Beispiele und Experimentergebnisse. Historische Berichte sind keine aktuellen Produktspezifikationen.

Ausführbarer Bolo-/Python-Einstieg: [English quickstart](../../dev/docs/bolo-quickstart.en-US.md), [deutsche Pflegequelle](../../dev/docs/bolo-quickstart.de-DE.src.md). Externe Tester können die lokal vorbereiteten [getrennten Installationspakete](../../dev/docs/tester-install.en-US.md) verwenden; keine Veröffentlichung erfolgt. Die öffentliche Spielausgabe allein enthält den Adapter weiterhin nicht.

Externe Erstinstallation: [englische Checkliste mit Abnahmekriterien](../../dev/docs/tester-checklist.en-US.md) und [Rückmeldevorlage](../../dev/docs/tester-feedback.en-US.md), Revision 1 für den festgelegten 0.20.0-Satz. Nur vorbereitet; keine externe Abnahme.

Spielbezogene natürliche Eingaben: [Profile, Presets und Replay-Kandidaten](../../dev/docs/input-profiles.de-DE.src.md). „Natürlich“ bezeichnet Bewegungswirkung; menschliche Leistungsgrenzen sind damit nicht empirisch nachgewiesen.

## Pflege und Nachweis

Regeln ausschließlich in AGENTS.md ändern. Entscheidungen hier kurz mit Quelle und Datum begründen. Ergebnisse mit Version/Commit und Prüfumfang angeben; frühere Prüfergebnisse nicht als neue Tests ausgeben. HANDOVER ersetzen, dauerhafte Erkenntnisse in die passende Wissensdatei überführen. Widersprüche an der Pflegequelle beheben, nicht nur weitere Gegenbehauptungen anhängen.

Diese operativen deutschen Dateien werden direkt gepflegt; keine parallelen `.src.md`-Kopien. Produktdokumentation und Word-Handbuch folgen unverändert dem Übersetzungsverfahren in AGENTS.md. Öffentliche Dateien müssen ohne privaten Checkout verständlich sein. Vertrauliche Ergänzungen bleiben im getrennten Bereich gemäß [Privatablauf](../../dev/docs/private-concepts.de-DE.src.md); fehlender Zugriff ist als Wissenslücke auszuweisen.

## Werkzeugzugang

- Codex verwendet AGENTS.md; bei ChatGPT ohne Repositoryzugriff die relevanten Dateien bereitstellen, keinen Zugriff behaupten.
- Claude Code: [CLAUDE.md](../../CLAUDE.md) importiert die zentrale Regeldatei.
- Gemini CLI: [GEMINI.md](../../GEMINI.md) importiert dieselbe Quelle.
- Grok Build unterstützt AGENTS.md in Projektwurzel und Unterordnern. Deshalb keine zusätzlichen `.grok/rules`-/`.cursor/rules`-Kopien anlegen. [Herstellerdokumentation](https://docs.grok.com/build/agents-window/rules), geprüft am 17.12.2026.
- Weitere Werkzeuge: zunächst AGENTS.md ausdrücklich lesen lassen; nur nach belegter Unterstützung einen dünnen Verweis ergänzen. Das Vorhandensein einer Datei garantiert nicht, dass jede Toolversion sie automatisch lädt.

Die Anbieterimporte sind anhand ihrer Dokumentation eingerichtet; separate Claude-/Gemini-/Grok-Laufzeittests wurden nicht durchgeführt.
