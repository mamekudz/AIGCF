# Konsolidierte Roadmap

Stand 17.12.2026. Planung ist keine Implementierungszusage. Detaillierte private Arbeitspakete bleiben im bestehenden internen Konzept; dieser Überblick enthält öffentlich belegte Ziele.

## Jetzt

1. Chrome 0.2.4: Freigabe abwarten, dann tatsächliche Storeinstallation mit Dienst 0.17.1 und Bolo prüfen. Abnahme: Regelbot und Modell verbinden, starten, pausieren, manuell übernehmen; bestehende Browser-KI erhalten. Store-ID und Native-Registrierung abgleichen. Abhängigkeit: öffentliche Installierbarkeit und ungestörter Browserzugriff.
2. Ungeklärte Stopps anhand konkreter Ursachen und Fokusdiagnose untersuchen; längere Partien einschließlich Reload, Tab- und Fokuswechsel. Keine automatische Wiederaufnahme nach Pause.
3. Neues Projektgedächtnis ab jetzt bei jeder Aufgabe pflegen; keine Abhängigkeit von diesem Chat.

## Kurzfristig

- Ballrettung und antizipierende Hindernisvermeidung verbessern. Frische Daten/Seeds, nachgewiesene Korrekturziele, vorab eingefrorene Auswahl und anschließender Vergleich mit Regelbot. Abnahme umfasst Fortschritt und Verluste, nicht nur Modellfehler.
- Replay-/Begleitdatenqualität und Trainingsfreigaben vervollständigen. Universelle Analyse-/Trainingsoperationen erst aus dem funktionierenden Bolo-Verfahren ableiten; keine geplanten API-Namen als bestehende Endpunkte dokumentieren.
- Paketverteilung jenseits benachbarter lokaler Checkouts konkretisieren, reproduzierbare Releases beibehalten; öffentliche npm-/PyPI-Veröffentlichung ist noch nicht entschieden.

## Mittelfristig

- Weitere Level, Geräte und längere Partien testen; Browser-/Native-Parität und End-to-End-Latenzen messen.
- Fähigkeiten und versionierte Beobachtungs-/Aktionsschemata erweitern; seedlose und nichtdeterministische Profile ehrlich deklarieren.
- Umfangreichere Oxyd-Agentenintegration und kooperative KI-Partner auf vorhandenen Mehrspielerbausteinen erproben. Spielhost und allgemeine Wettbewerbsinfrastruktur trennen.
- Hostabhängige Trainings-/Prüfwerkzeuge erst bei konkretem Nutzen weiter verallgemeinern.

## Langfristig und experimentell

- Unity native/Web, weitere Engines und externe Trainingsumgebungen über Adapter. Zunächst zweiter unabhängiger Adapter mit Konformitätsfällen; kein vollständiger Unity-Adapter beauftragt.
- Verteilte Prozesse/Rechner: Transport, Identität, Sitzung, Abbruch und Zeitautorität ergänzen, fachliche Operationen erhalten.
- WebAssembly, WebGPU/WebGL und geeignete Modellformate bei gemessenem Bedarf; CPU-Rückfall und Geräteabweichungen berücksichtigen.
- Reinforcement Learning, bessere menschliche Demonstrationen und gegebenenfalls Online-Lernen sind Ideen; nicht gegenwärtiges Spielverhalten.
- Wiederverwendbarer Projektgedächtnisstandard für Oxyd Classics, Bolo, Spacola, µGulp und µPhotoFrame. Noch keine Änderungen an diesen Projekten.
- **µGulp AI Context Synchronization:** spätere Idee für automatisierte anbieterübergreifende Kontextpflege. In dieser Aufgabe ausdrücklich nicht implementieren. Konfliktauflösung, Vertraulichkeit und menschliche Kontrolle zuerst entwerfen.

## Offene Entscheidungen

Freigaben und Herkunft menschlicher Trainingsdaten, universelle Replay-/Datensatzprofile, Qualitätsziel und Gerätebudget, zweites konkretes Spiel/Engineprofil, Remote-Autorisierung sowie Vertrieb der Pakete. Keine belastbare Stone-Cube-Adapterplanung vorhanden. Entscheidungen erst bei Bedarf klären, keine Produktanforderungen erfinden.
