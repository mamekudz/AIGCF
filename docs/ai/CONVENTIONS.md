# Konventionen – Navigationshilfe

Die verbindlichen Regeln stehen vollständig in [AGENTS.md](../../AGENTS.md). Diese Datei ist ein Wegweiser, keine zweite Regelkopie.

| Thema | Maßgeblicher Abschnitt / Quelle |
| --- | --- |
| ESM, amerikanisches Englisch, vier Leerzeichen, Semikolon, Benennung/JSDoc | AGENTS: Syntax und Benennung |
| Byte, KB, MB, GB, TB jeweils auf Basis 1024; ausdrücklich nicht KiB/MiB/GiB | AGENTS: Syntax und Benennung |
| Git-Verlauf, Branches, Benutzeränderungen, Veröffentlichungserlaubnis | AGENTS: Git, Autorisierung und Vertraulichkeit |
| Versionen und Veröffentlichungszeit einschließlich Uhrzeit | AGENTS: Versionierung und Unabhängige Chrome-Versionierung |
| en-US-Programmtexte, i18x-APIs und acht Katalogsprachen | AGENTS: i18x |
| Deutsche README-/Markdown-/Word-Pflegequellen und Vergleichsstände | AGENTS: Deutsche Dokumentationspflege |
| Direkte Pflege des KI-Gedächtnisses, Vorher/Während/Nachher | AGENTS: Einstieg und kontinuierliche Pflege |
| µGulp-Titel/Logo, eingeklappte Gruppen, stabile Tasknamen, Schreibsperren | AGENTS: Werkzeuge und Arbeitsweise |
| NAS ohne Löschung zusätzlicher Zieldateien, Git-/Servertasks | AGENTS: Sicherung und Veröffentlichung |
| Fremdrechte, Beiträge und TDM | [CONTRIBUTING.md](../../CONTRIBUTING.md), [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md), [AI_POLICY.json](../../AI_POLICY.json) |

## Prüfungen auswählen

`npm ci`, `npm run build`, `npm test`, `npm run tasks` bilden die allgemeine Abnahme. Für reine Dokumentation mindestens Links, Textformat, Regeln, öffentliche Freigabeliste und vorhandenen `npm run check` prüfen; Runtime-Tests nicht als neu bestanden behaupten, wenn sie nicht ausgeführt wurden.

Fachtests über die tatsächlichen [package.json-Scripts](../../package.json): Challenge, Transport, Python, Uhr, Browserpilot, Replay, Lernen, Native Messaging und Referenzintegration. Optionale Referenztests benötigen ausdrücklich konfigurierte Spielquellen. `npm run test:native-browser` verändert nur seine isolierte Testumgebung; ein echter Chrome-/Store-Test ist gesondert zu beobachten. Allgemeine Tests und Beta-Tests sequenziell ausführen, da Exporttests dist erneuern.

## Sparsamer Kontext

Pro Aufgabe ein klares Ziel, kurze aktuelle Übergabe und nur benötigte Fachquellen lesen. Keine vollständigen Logs, generierten Artefakte oder unveränderten API-Texte in das Gedächtnis kopieren. Modellwahl auf Komplexität abstimmen; keine schnell veraltenden Anbieterempfehlungen zu verbindlichen Projektregeln machen.
