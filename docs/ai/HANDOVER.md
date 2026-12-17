# Aktuelle Übergabe

Stand: 17.12.2026. Branch und Arbeitsbaum beim Einstieg neu prüfen.

## Aktueller Stand

- Veröffentlichungsauftrag 0.18.0 vom 17.12.2026 über git:publish auf main, anschließend backup:nas. Ausgangscommit 38e59ac (AIGCF 0.17.2); Aufgabenbranch und main lagen vor Übernahme auf demselben Commit. Arbeitsbaum zu Beginn sauber. Die früheren fünf Fehlerkorrekturen und die vollständige NAS-Erweiterung sind bereits veröffentlicht.
- AIGCF 0.18.0 ist für den beauftragten Veröffentlichungsschritt datiert. Chrome weiterhin 0.2.4, Replay-/Vertragsversion 0.2.0. Git-Veröffentlichung und NAS-Kopie sind ausdrücklich beauftragt; Taskausgabe und Remote-Abgleich belegen ihren Abschluss. Kein Store-Upload. Store zuletzt über sichtbare aktualisierte Oberfläche weiterhin in Prüfung; keine bestätigte Storeinstallation.

## Umgesetzte Verbraucherhinweise

1. Proxy: je 30 Sekunden für Verbindungsaufbau und Antwort, konfigurierbar mit drittem Argument { timeoutMs }. Timeout trennt nur die betroffene Verbindung, beendet dort alle offenen Aufrufe und entfernt Timer. Neue ausdrückliche Aufrufe verbinden neu; keine automatische Wiederholung gesendeter Aktionen oder Übernahme alter Antworten.
2. Budgets: capabilities(false).limits kann ticks, events, observations, attempts und sessions setzen. Positive sichere Ganzzahlen, bei Challenge-Erstellung kopiert/eingefroren. Alte Standardwerte bleiben bestehen. Schrittbetrieb, terminierte Aktionen, Reset, Echtzeit und Replayverifikation nutzen diese Grenzen; capabilities und Übungsberichte zeigen effektive Werte. Clients/Replays können keine eigenen Grenzen erzwingen. Transportgrößen bleiben separat begrenzt.
3. adapter.open(profile, options, spec) erhält zusätzlich eine isolierte vollständige Spec, bestehende Argumente unverändert.
4. localhost weiterhin abgewiesen, 127.0.0.1 und local_clients_only ausdrücklich dokumentiert.
5. MCP serverInfo.version verwendet die Paketversion, optional serverVersion des Hosts. MCP-Protokollversion und Replayversion bleiben getrennt.
6. Gate.change meldet unknown_group getrennt von sealed_profile.
7. examples/rotation.mjs und rotation-demo.mjs liefern ein ausführbares unabhängiges Beispiel auch im Paket. Testfixture reexportiert denselben Adapter; keine parallele Implementierung.

## Prüfungen am 17.12.2026

- Vor Korrektur gezielte fehlgeschlagene Regressionen für unbeschränkte Proxy-Wartezeiten, fehlende Budgetbindung und fehlende Spec-Übergabe; danach bestanden.
- npm ci (Audit null Befunde), Build, Taskliste, git diff --check und npm run example:rotation erfolgreich; Beispiel verified:true.
- Vollständige AIGCF-Suite mit AIGCF_REFERENCE_ROOT und AIGCF_BOLO_ROOT: 92 Tests erfolgreich, keine Auslassungen. Acht gemeinsame Referenztests ebenfalls erfolgreich.
- Neue Regressionen: acht stumme Proxy-Aufrufe, Wiederverbindung ohne Wiederholung, späte alte Antworten, Verbindungsaufbau-Timeout, ungültige Fristen; eingefrorene/ungültige Budgets; 20160 Ticks, 2100 Beobachtungen und Replay mit 2184 Einträgen; Budgetgrenzen über Reset und Echtzeit; fehlende Eventreserve vor Warteschritten; isolierte Spec; MCP-Implementierungsversion und Gruppenfehler. Paket-/Exportgrenze einschließlich der zwei ausdrücklich erlaubten Beispiele geprüft.
- Bolo: 13 Tests aus test.mjs, report.test.mjs und browser-ai.test.mjs bestanden, einschließlich Regeln/Modell, Start/Pause/manuelle Übernahme, Tastatur/Latenz, REST/MCP, Python und Replay. Optionale Gymnasium-Umgebungsprüfung nicht verfügbar.
- Oxyd: 13 Tests aus practice-report.test.mjs, timing.test.mjs, solo-clock.test.mjs und mcp.test.mjs bestanden, einschließlich echter Spiel-/Replayabläufe. Lokale Spielpakete nutzen die AIGCF-Junctions; Spielquellen und portable Veröffentlichungsartefakte nicht bearbeitet. Kein vollständiger Test sämtlicher Landschaften und keine eigene End-to-End-Abnahme des privaten Verbraucheradapters.

Lokale Protokolle: .local/consumer-*. Produktdokumentations-Pflegequellen und Projektgedächtnis aktualisiert. Übersetzungsvergleichsstände nicht verändert; i18x-Rückstand jetzt 100 deutsche und je 237 Einträge der weiteren Zielsprachen.

## Grenzen und nächste Schritte

Ein Client-Timeout beweist keine serverseitige Nichtausführung und macht eine Aktion nicht rückgängig. Längere Berechnungen benötigen eine ausdrücklich höhere Frist; große Replays bleiben an unabhängige Transportlimits gebunden. Nutzer/Verbraucher können nach Veröffentlichung mit ihren eigenen Adaptern gegenprüfen. Nach erfolgreicher Veröffentlichung kann die Verbraucher-Gegenprüfung erfolgen. Private Verbraucherberichte/Konzepte bleiben unter dev/docs/internal, Trainingsdaten und Konfigurationen unter .local; weder öffentlich getrackt noch freigegeben. Keine Änderungen an Einladungen oder externen Issues.
