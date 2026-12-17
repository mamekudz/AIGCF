# Checkliste für die unabhängige Erstinstallation

Revision 1, 17.12.2026. **Vorbereitet, nicht versendet; keine externe Abnahme erfasst.** Mit der [Installationsanleitung](tester-install.de-DE.src.md) verwenden und vor Beginn die [Rückmeldevorlage](tester-feedback.de-DE.src.md) kopieren.

## Umfang und festgelegter Paketsatz

Ziel: Eine Person außerhalb des Entwicklungsablaufs soll allein anhand der schriftlichen Anleitung die gelieferten Pakete installieren, den Python-Bolo-Bot starten und sein Ergebnis verstehen und überprüfen können. Die Person darf diesen Satz nicht vorbereitet und das Referenzbeispiel nicht bereits installiert haben. Frühere AIGCF-/Bolo-Erfahrung erfassen; eine automatisierte saubere Installation durch den Betreuer ist kein unabhängiger Test.

Erstes geplantes Abnahmeziel ist **Windows x64**, mit Node.js ab 22.19, npm und Python ab 3.10 in PATH. Die lokale Vergleichsumgebung verwendete Node 22.19.0 und Python 3.12.10. Tatsächliche Versionen erfassen. macOS-/Linux-Versuche sind explorativ und getrennt zu berichten; sie belegen weder die Windows-Abnahme noch allgemeine Plattformunterstützung. Browser, Erweiterung, GPU, Git-Checkout, Oxyd-Installation oder globale Python-Pakete sind nicht erforderlich. Internetzugriff für die fixierten npm-Abhängigkeiten ist erforderlich.

Diese Revision gilt ausschließlich für AIGCF **0.20.0**, `release.json`-Satzkennung **730f77a6901e4ee0**:

| Datei | Erwarteter SHA-256 |
| --- | --- |
| `release.json` | `551cf0758182c5629d3203e18cab4bda94b0f970577f8cebbeefa3287c6e2d0e` |
| `install.py` | `2f03c05edb8749d4ca4f04312e6bcc25580d31247d78173df93b0397a57a7e61` |

Das Bolo-Archiv heißt `bolo-adapter-f2c0bef93f36525f.zip`. Den vollständigen Satz aus sechs Dateien gemäß Installationsanleitung beziehen, einschließlich `aigcf-0.20.0.zip`. Dies sind vorbereitete Artefakte, keine öffentlichen Downloadlinks. Beide Hashes vor Ausführung des Installers über den vereinbarten vertrauenswürdigen Kanal bestätigen. Hashes in einem Dokument authentifizieren das Dokument nicht. Bei geändertem Satz muss der Betreuer die Checkliste überarbeiten und die Vergleichswerte neu prüfen; Versionen nicht mischen.

## Vorbereitung durch den Betreuer vor späterer Übergabe

- [ ] Exakten Satz, seine sechs unveränderten Dateien, Rechtehinweise und bisherigen lokalen Installationsnachweis bestätigen.
- [ ] Checkliste, Rückmeldevorlage und Installationsanleitung als separate Begleitdokumente beilegen, die vor dem Entpacken lesbar sind. Eingefrorene Archive und Manifest nicht bearbeiten. Die Begleitdokumente wurden nach Erstellung dieses Satzes ergänzt.
- [ ] Unabhängige Testperson auswählen und Übergabe-/Rückmeldekanal erst bei autorisiertem Kontakt und Versand vereinbaren. Im Rahmen dieser Vorbereitung weder öffentliches Issue anlegen noch etwas versenden.
- [ ] Nicht identifizierende Versuchskennung vergeben. Identität und Kontaktdaten aus öffentlichen Projektnotizen ausschließen. Zuständige Person für Berichtsbewertung und offene Roadmap-Hindernisse festlegen.
- [ ] Erklären, dass der erste Versuch anhand der schriftlichen Anleitung erfolgen soll. Angeforderte Hilfe erfassen; Umgebung nicht unbemerkt reparieren. Keine feste Zeitvorgabe oder Erfolgsquote.

## Testercheckliste und Abnahmekriterien

Je Kennung **PASS**, **FAIL**, **BLOCKED** oder **NOT RUN** mit Nachweis in der Vorlage erfassen. PASS benötigt ein beobachtetes Ergebnis; ein Häkchen allein reicht nicht. BLOCKED bedeutet, dass eine Voraussetzung die Prüfung verhindert; FAIL bedeutet, dass die ausgeführte Prüfung dem erwarteten Ergebnis widersprach. Abhängige Prüfungen bei Fehler oder Blockade stoppen und Erstversuchsbericht erhalten.

| ID | Aktion | PASS-Kriterium und Nachweis |
| --- | --- | --- |
| A1 | Betriebssystem, Architektur, Shell, Python-/Node-/npm-Versionen und Vorerfahrung erfassen. Neues beschreibbares Ziel außerhalb jedes Entwicklungscheckouts wählen, möglichst mit Leerzeichen. | Voraussetzungen erfüllt; Ziel existierte nicht. Kein Spielcheckout des Entwicklers oder private Konfiguration verwendet. Vorhandenen npm-Cache erfassen, persönlichen Cache dafür nicht leeren. |
| A2 | Hashes von `release.json` und `install.py` vergleichen; danach im Bezugsordner `python install.py verify release.json` ausführen. | Beide vertrauenswürdigen Hashes und Satzkennung stimmen; Exitcode 0, Ausgabe `verified: true`, `aigcf: "0.20.0"`. Bei unbestätigter Herkunft oder Hashes vor Ausführung des Installers stoppen. |
| A3 | Gemäß Anleitung ins neue Ziel installieren. | Exitcode 0, Ausgabe `status: "ready"` und `installation.json` ebenfalls `ready`. Getrennte Ordner `AIGCF/`, `Bolo/` und `run-bolo.mjs` vorhanden. Keine Quelländerungen, Downloads fehlender Ressourcen, Administratorrechte oder manuelle Reparatur von Paketverknüpfungen nötig. `install.log` erhalten. |
| A4 | `node "<target>/run-bolo.mjs"` mit Standardargumenten ausführen. Ein Aufruf führt bereits zwei frische Partien aus. | Exitcode 0; `verified: true`, `reproducible: true`, `stopReason: "won"`, `result.solved: true`. Vollständige Ergebniszusammenfassung und ausgegebenen Laufordner erfassen. |
| A5 | Laufordner öffnen und unten genannte Dateien ansehen. | Alle fünf Nachweisdateien vorhanden. `verification.json`: `first.valid: true` und `repeat.valid: true`; `manifest.json`: AIGCF 0.20.0, `verified: true`, `reproducible: true`, `stopReason: "won"`, Laufzeit-/Enginekennungen und Artefakthashes. Kennzahlen und Abweichungen vom lokalen Vergleich erfassen. |
| A6 | `node "<target>/run-bolo.mjs" --verify "<run-directory>/replay.json"` mit tatsächlichen Pfaden ausführen. | Exitcode 0 und `verification.valid: true`. Konsolenausgabe erhalten. Prüft gespeicherte Aufnahme ohne neue Botpartie. |
| A7 | Denselben Installationsbefehl mit bereits installiertem Ziel wiederholen; bewusste Negativprüfung. | Exitcode ungleich 0, Meldung enthält `new target directory`; vorhandene `installation.json` weiterhin `ready`, A5-Nachweise vorhanden. Keine Neuinstallation, Überschreibung oder Bereinigung angeboten. Ziel nicht löschen, um diese Prüfung bestehen zu lassen. |
| A8 | Verständnisfragen beantworten, sämtliche Hilfen und Unklarheiten erfassen, Nachweise auf persönliche Informationen prüfen. | Testperson findet Ergebnis und Replay, kann Verifikation von Reproduzierbarkeit unterscheiden und anhand der Anleitung die Beschränkung auf den bekannten Fall erklären. Bericht erfasst A1–A7, tatsächliche Ergebnisse und Hilfen. Betreuer bewertet die Antworten statt Erfolg aus Exitcodes abzuleiten. |

`<target>` und `<run-directory>` vor Ausführung ersetzen; Anführungszeichen bei Leerzeichen erhalten. In PowerShell direkt nach jedem Befehl `$LASTEXITCODE` prüfen; in POSIX-Shell `echo $?`. Befehle nicht parallel ausführen und Installation wegen der lokalen npm-Verknüpfungen nicht verschieben.

Dieser Referenztest läuft im Terminal; es wird kein sichtbares Spielfenster erwartet.

Erforderliche Laufdateien: `result.json`, `replay.json`, `repeat-replay.json`, `verification.json`, `manifest.json`. Lokaler bekannter Vergleich: 323 Ticks, 81 Entscheidungen, 9073 ms Simulationszeit, keine Verluste. Jede Abweichung zur Prüfung erfassen; Bot oder Aufnahme nicht passend verändern. Wandzeit, Ordnernamen und rohe Replaybytes dürfen abweichen. `reproducible: true` vergleicht zwei Läufe dieser Umgebung unter Ausschluss ausschließlich der Wandzeitfelder und beweist keine plattformübergreifende Deterministik. Abweichende Spielkennzahlen bleiben auch bei gültiger Replayprüfung eine offene Abweichung.

## Gesamtentscheidung und Wiederholungsregeln

- **Unabhängige Erstinstallation abgenommen:** A1–A8 PASS, keine zusätzlich nötige Anleitung, Umgehung oder Betreuereingriff, keine ungeklärte Vergleichsabweichung. Betreuer dokumentiert Entscheidung mit Satzkennung, Plattform, Berichtkennung und Nachweisen. Gilt nur für dieses Paket, diese Umgebung und schriftlichen Weg; schließt nicht die gesamte Community-Phase ab.
- **Technisch funktionsfähig, Hilfe erforderlich:** A2–A7 bestanden, aber zusätzliche Anleitung oder Hilfe nötig. Technischen Erfolg erhalten, Dokumentationshürde erfassen; unabhängige Abnahme bleibt offen.
- **Nicht abgenommen:** irgendein FAIL, BLOCKED, NOT RUN, fehlender Nachweis oder ungeklärte Abweichung. Grund nennen. Fehlende Voraussetzungen sind nicht automatisch ein Softwarefehler, zählen aber nicht als erfolgreiche Installation.

Bei unerwartetem Fehler Befehl, Exitcode und Meldung sichern. Keine Aufnahmen ändern, Hashprüfungen umgehen, Sperren löschen, Rechte erhöhen oder wiederholt über dasselbe Ziel installieren. Nach fehlgeschlagener Einrichtung Log erhalten und für vereinbarte Wiederholung nach Ursachenklärung neues Ziel wählen. Erstversuch und jede Wiederholung einschließlich Hilfe und Änderungen getrennt erfassen. Nach Anleitungskorrektur ist eine erfolgreiche Wiederholung derselben Person nützlich, stellt aber keinen unbeeinflussten Erstkontakt wieder her; neuen unabhängigen Versuch planen.

## Nachweise und Rückmeldungen

Für die erste Bewertung ausgefüllte Vorlage und kurze bereinigte Konsolenauszüge vorbereiten. Originalnachweise lokal erhalten. Logs und Manifeste können Benutzernamen, absolute Pfade oder Gerätedetails enthalten; persönliche Angaben aus Kopien entfernen, Bereinigungen markieren und Originalreplays unverändert lassen. Keine vollständigen Arbeitsordner, npm-Caches, Zugangsdaten, privaten URLs oder Spielarchive anhängen. Die fünf originalen Laufdateien nur bei Diagnosebedarf über den später vereinbarten privaten Kanal bereitstellen; bereinigte Kopien sind kein Original-Hashnachweis.

Keine automatische Telemetrie oder Einreichung. Feedback erlaubt keine Veröffentlichung von Namen, Zitaten, Logs oder Projekten. Aktuell nur Vorbereitung; keine Testperson kontaktiert, keine externe Abnahme behauptet.
