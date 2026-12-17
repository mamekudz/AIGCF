# Aktuelle Übergabe

Stand: 17.12.2026. Beim Einstieg Branch und Arbeitsbaum neu prüfen; diese Datei ist eine Momentaufnahme.

## Ausgangsstand

- Branch `main`; Ausgangscommit `0c95a48` (öffentlicher Stand). Arbeitsbaum vor dieser Aufgabe sauber.
- Framework/Dienst 0.17.1, Chrome 0.2.4, Protokoll 0.2.0. GitHub-Beta vorhanden: [v0.17.1-chrome-0.2.4](https://github.com/mamekudz/AIGCF/releases/tag/v0.17.1-chrome-0.2.4).
- Store 0.2.4 zuletzt am 17.12.2026 ca. 08:49 Europe/Berlin aktualisiert geprüft: Überprüfung ausstehend, nicht veröffentlicht. Wiederkehrende Prüfung angelegt; Installation/Verbindung erst nach Freigabe testen. Keine Storeinstallation behaupten.

## Diese Aufgabe

Anbieterunabhängiges Projektgedächtnis tatsächlich angelegt: AGENTS.md übernimmt bisherige Regeln; CLAUDE.md/GEMINI.md sind dünne Verweise. Neun Dateien unter docs/ai dokumentieren Kontext, Architektur, Entscheidungen, Konventionen, offene Probleme, Erkenntnisse, Planung und Übergabe. Öffentliche Dateifreigabe ergänzt; historische Einleitungen relevanter Fachquellen eingeordnet. Keine Laufzeitänderung, kein Modelltraining, kein Push oder Deployment.

Relevante Änderungen: AGENTS.md, CLAUDE.md, GEMINI.md, docs/ai/*, dev/public-files.json, ausgewählte dev/docs/*.de-DE.src.md sowie README-Pflegequelle. Produktversionen bleiben unverändert (Dokumentationskonsolidierung).

## Prüfstatus

Am 17.12.2026 erfolgreich: `npm run check`, `npm run build`, `npx gulp export`, `git diff --check` sowie alle sechs Tests aus `node --test dev/tests/project.test.mjs` (keine Auslassungen). Zusätzlich 21 Markdown-Dateien auf UTF-8 ohne BOM/LF, 84 lokale öffentliche Links, neun Wissensdateien, beide Anbieterimporte und Erhalt aller bisherigen Regelabschnitte geprüft. Der Export enthält die neuen Wissensdateien und keine internen Quellen. Die gesamte Laufzeit-/Spieltestsuite wurde für diese reine Dokumentationsänderung nicht erneut ausgeführt. Historisch wurde vor GitHub-Veröffentlichung 0.2.4 die allgemeine Suite mit 73 bestandenen und drei optional ausgelassenen Tests berichtet; dies ist kein heutiger Testlauf. Separate Werkzeuge Claude Code, Gemini CLI und Grok Build wurden nicht gestartet. Vorhandener i18x-Rückstand: 96 deutsche und je 233 Einträge in den übrigen sechs Zielsprachen fehlen; kein neuer Programmtext wurde eingeführt. Der README-Hinweis wurde nur in der deutschen Pflegequelle ergänzt; Übersetzungen und Vergleichsstände bleiben bis zum vorgesehenen Schritt unverändert.

## Nächste Schritte

- Nach Store-Freigabe offizielle Installation, richtige Hostregistrierung und beide Agenten auf öffentlichem Bolo prüfen. Keine Entwurfs-CRX als Storeinstallation zählen; Benutzerinstallation erhalten und aktive Eingabe nicht stören.
- Weitere Modellverbesserung nur mit frischen Test-Seeds; bekannte Leistungsgrenzen bleiben bestehen.
- Weitere Aufgaben mit AGENTS.md, dieser Übergabe und aufgabenbezogenen Quellen beginnen. Private Konzepte bei Bedarf berechtigt hinzunehmen, nicht ins öffentliche Gedächtnis kopieren.

Wissenslücken und Entscheidungen: [KNOWN_ISSUES](KNOWN_ISSUES.md), [ROADMAP](ROADMAP.md). Insbesondere keine bestätigte Stone-Cube-Integration, keine vollständigen fremden Chat-Memories und kein Nachweis angenommener privater Mitarbeitereinladungen.


## Projektübergreifender Abgleich 17.12.2026

Standardstruktur vollständig vorhanden. Neue private Verbraucherrückmeldung unter dev/docs/internal/stone-cube-feedback-2026-12-17.md gesichert, öffentlicher Wissenslückenhinweis neutral ergänzt. Keine Fehlerkorrektur, keine neue Produkttest-Ausführung und keine Veröffentlichung. Öffentliche Markdown-Verweise im Rahmen der projektübergreifenden Dokumentationsprüfung prüfen.

## Veröffentlichungsauftrag 17.12.2026

Der Entwickler hat die Veröffentlichung dieses Projektgedächtnisses über `git:publish` und anschließend `backup:nas` ausdrücklich beauftragt. Die Taskausgaben und Git-Remote sind der Nachweis des Abschlusses; dieser Eintrag wird vor dem Commit erstellt. Keine neue Produktversion oder Store-Einreichung.

Der übergeordnete lokale KI-Kontextbereich wurde geprüft und bleibt privat außerhalb dieses Repositorys. Die projektübergreifenden Ergänzungen und private Verbraucherrückmeldung bleiben erhalten. Interne Quellen sind weder öffentlich freigegeben noch getrackt; der private Veröffentlichungsworkflow wird durch diesen Auftrag nicht ausgeführt.
