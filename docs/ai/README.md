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

Externe lokale KI-Prozesse: [Prozessvertrag und Python-/Bolo-Lauf](../../dev/docs/process-agent.de-DE.src.md), ab Entwicklungsstand 0.22.0 lokal auf Windows und ab 0.29.0 unter Ubuntu 24.04 in WSL2 geprüft; eigene macOS-Abnahme offen; Browserkopplung siehe folgenden Abschnitt.

Gemeinsame Enginegrundlage ab 0.23.0: [Spielprofile und Fähigkeiten](../../dev/docs/game-profiles.de-DE.src.md), [authentifizierte Browserkopplung und sichtbarer Schnellstart](../../dev/docs/browser-coupling.de-DE.src.md). Erste Unity- und Unreal-Bindungen siehe unten.

Unity ab 0.24.0: [Paket, Szene, gemeinsamer Python-Bot und Engine-Abnahme](../../dev/docs/unity.de-DE.src.md). Windows-Editor 2022.3.13f1 geprüft.

Unity 0.25.0 ergänzt den lokalen Windows-Player-Build, grafische Editor-/Player-Abnahme und exportierbare, unabhängig geprüfte Raster-Diagnosejournale. Ab 0.32.0 ist zusätzlich der native Windows-IL2CPP-Player automatisiert abgenommen. Siehe dieselbe Unity-Fachquelle; weitere Plattformen bleiben offen.

Unity-Web ab 0.26.0: [lokaler WebGL-Build, authentifizierte Browserkopplung und Replaydownload](../../dev/docs/unity-web.de-DE.src.md). Echtes WASM/IL2CPP unter Windows/Edge und lokalem HTTP geprüft; ab 0.31.0 zusätzlich lokales HTTPS/WSS auf Loopback; ab 0.34.0 HTTPS-Seite auf einer LAN-Origin mit Loopback-WSS; ab 0.35.0 Playwright Firefox über HTTP, Loopback-HTTPS und LAN-HTTPS. Öffentliche CA, Remote und Safari bleiben offen.

Unreal ab 0.27.0, sichtbar und verpackt ab 0.28.0, PIE ab 0.30.0, Live ab 0.33.0: [englischer Schnellstart](../../unreal/AIGCF/README.md), [C++-Plugin, Blueprint und Replayprüfung](../../dev/docs/unreal.de-DE.src.md). Windows-Editor 5.8.4 kopflos, als Editor-Spiel, als Windows-Spiel, mit zwei PIE-Fenstern und mit Engine-Uhr-Live geprüft.

Situationsaustausch: [Formatentwurf mit Beispielen](../../dev/docs/situations.de-DE.src.md), `aigcf-situation/1-draft.1`. Replay, eindeutige Zielposition, Beobachtungsdigest, optionales Abbild und externe Replayquellen. Ab 0.36.0 Validator und lokaler Dateiimport als Node-API; kein HTTPS/Restore oder automatisches Nachspielen.
