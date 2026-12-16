# Echtzeituhr und Zeitmessung – AIGCF 0.6.0

## Verfügbarer Umfang

`SoloClock` übernimmt Tickplanung, Eingabeplanung, Lückenmessung, begrenztes Aufholen und Journalverdichtung aus OxydClassics. Die Spielaktionen werden nun ausdrücklich vom Adapter geteilt. Kaffeetassen, Mausknöpfe und Tastennamen sind keine Regeln des gemeinsamen Kerns. Die Herkunft der Ausgangsdatei steht in `dev/migration-source.json`.

Das Protokoll bleibt 0.2.0. Bestehende schrittbasierte Deskriptoren und Replays bleiben kompatibel. Ein Deskriptor aktiviert die zusätzlichen Funktionen mit `realtime: true` und/oder `timing: true`; ohne Opt-in bleiben die bisherigen zwölf Operationen erhalten. Die Adapterfähigkeiten müssen `clock: ["steps", "realtime"]` tatsächlich anbieten, bevor eine Echtzeitsitzung angelegt werden kann. Echtzeit benötigt die Gruppe `simulation` und die Übungspolitik `practice`.

## Adaptervertrag für Echtzeit

Der vertrauenswürdige Adapter bietet zusätzlich `clock` mit folgenden Funktionen:

- `neutral(ticks)` erzeugt eine gültige neutrale Eingabe für die angegebene Tickzahl.
- `slice(input, offset, ticks)` erzeugt einen gültigen Teil einer angenommenen Eingabe. `offset` zählt bereits ausgeführte Ticks dieser Eingabe. Das Ergebnis enthält eine positive Tickzahl bis zur angefragten Länge. Kontinuierliche Steuerung bleibt erhalten; Einmalaktionen erscheinen ausschließlich im richtigen Teil. Der Adapter kann beispielsweise den ersten Tick einzeln ausführen.
- Optional `pauseMs(state, input)` liefert nach der Ausführung eine endliche nichtnegative Pause in Millisekunden. Während dieser Zeit wird kein Simulationsrückstand erzeugt. Eine spielbedingte Pause bleibt damit Adapterwissen. Sie ist keine allgemeine Agenten-Pausefunktion.

Beispiel für einen Adapter mit ausschließlich kontinuierlichen Aktionen:

```js
clock = {
    neutral: (_ticks) => ({ ticks: _ticks }),
    slice: (_input, _offset, _ticks) => ({ ..._input, ticks: _ticks })
};
```

Das Beispiel ist eine Klassenfeldeigenschaft. Für Einmalaktionen ist die zweite Funktion entsprechend anzupassen; unverändertes Wiederholen wäre falsch. Ausführbare Beispiele mit Geschwindigkeit und Einmalimpuls stehen in `dev/tests/fixtures/timed.mjs`. Ein testlokaler Bolo-Wrapper ergänzt nur diese Fähigkeit, ohne Bolo-Dateien zu verändern.

Die Engine liefert eine endliche positive Simulationsrate. Unterschiedliche Raten werden unterstützt; Änderungen innerhalb eines Laufs einschließlich seiner Neustarts führen derzeit zu `rate_changed`. Die Uhr benötigt einen monotonen Zeitgeber. `new Challenge({ adapter, gate, now })` kann für Tests einen eigenen Millisekundengeber erhalten. Die normale Node-Laufzeit verwendet `performance.now()` und einen periodischen Scheduler. `SoloClock` selbst erzeugt keine Timer und benötigt keine Browser- oder Node-Imports.

## Ausführung und Grenzen

`step` führt in Echtzeit keine beliebig schnellen Schritte aus, sondern stellt Eingaben in die Warteschlange. `atTick` darf die bisher belegte Zeit nicht überlappen. `queuedUntil` ist die erste wieder freie Tickposition. Unbelegte Ticks erhalten neutrale Aktionen. Ein explizit gesendeter neutraler Befehl zählt als abgedeckte Eingabe; eine Lücke zählt als fehlende Abdeckung.

Planungsfenster und maximaler Rückstand betragen höchstens 240 Ticks und werden durch `capabilities().limits.ticksPerCall` weiter begrenzt. Ein größerer Rückstand führt zu `realtime_overrun`, statt unkontrolliert sehr viele Ticks nachzuholen. Das übernommene Gesamtbudget von 20.000 Ticks über alle Versuche bleibt bestehen. Der Grenzfall meldet `exhausted`. Weitere Eingaben werden abgewiesen. Die Journalverdichtung prüft auch Zeilen- und Tickgrenzen des konkreten Adapters.

Aufträge, Timerarbeit und Beobachtungen laufen durch dieselbe Warteschlange. Berechtigungsentzug und `close()` löschen die Timer, schließen Treiber und verhindern verspätete neue Schritte. Nach einem Schedulerfehler bleibt die Sitzung fehlgeschlagen und muss geschlossen werden. Ein regulärer Neustart beginnt bei Tick null, erhält aber Versuchs- und Zeitdiagnostik. Vorhersagen sind weiterhin ausschließlich im Schrittbetrieb möglich.

## Zeitmessung und Schnittstellen

Mit `timing: true` wird `GET /v1/sessions/{id}/timing` bzw. die Operation `timing` verfügbar. WebSocket, MCP und Python verwenden dieselbe Operation. Im Python-SDK ist sie als `client.timing()` erreichbar; die generierte Tabelle enthält sie als optionale Erweiterung, auch wenn ein konkreter Dienst sie nicht anbietet.

Die Antwort enthält die bekannten Divisionsangaben, `hz`, `ticks`, `simulatedMs`, Versuchshistorie, `realMs`, `attemptRealMs` und Ereignisse. Simulationszeit ist `ticks * 1000 / hz`; monotone verstrichene Zeit wird separat gemessen. Ohne spezielle Adaptermessung endet die Zeit eines Versuchs beim erkannten Endzustand. Beim bestehenden Oxyd-Timing-Adapter werden dessen `clock`-Messwerte, Zeitmarken und versionierte zusätzliche Metriken weiterverwendet. Für Ereignisse ohne gemessenen Zeitpunkt wird kein genauer Zeitpunkt erfunden.

Echtzeitsitzungen ergänzen `realtime` mit Warteschlangengrenze, neutralen Ticks, maximalem Rückstand, letzter Eingabe, Pausenrest, Erschöpfung und Lückenanzahl. `clockAttempts` enthält Diagnostik je Versuch. Diese lokale Messung ist kein manipulationssicherer Wettbewerbsnachweis. Persistente Ranglisten, Disqualifikationspolitik und Kurserfassung sind nicht übernommen; das kompatible Feld `course` bleibt `null`.

Replay-Verifikation spielt die tatsächlich protokollierten Eingaben erneut aus, ohne eine Echtzeituhr oder Wartezeiten zu starten. Wandzeitwerte werden nicht als Beleg deterministischer Spielphysik gewertet. Lokale Übungsberichte behalten ihren bisherigen schrittbasierten Geltungsbereich; Echtzeitberichte werden dadurch nicht stillschweigend offiziell oder gleichwertig.

## Architekturgrenzen

Protokollversion, Validierung, Gate, Vertragsgenerator und Uhr lassen sich ohne Node- oder Browserimporte laden. Der vorhandene `Challenge`-Host verwendet weiterhin Node für kryptografische Hashes/UUIDs, die Transporte für HTTP/WebSocket. Das ist eine Referenzimplementierung und keine Forderung, dass native Engines JavaScript ausführen müssen. Der interne Architekturentwurf unter `dev/docs/internal/agenten-konzept.de-DE.src.md` beschreibt Bolo-Pilot, Agentenvarianten und die geplante Unity/native Gegenprüfung; er ist nicht Teil des öffentlichen Pakets.

Der heutige Vertrag bleibt ein diskreter Einzelspielervertrag mit Seed und PNG/Rasterbeobachtungen. Nichtdeterministische, seedlose oder anders strukturierte Engines benötigen eine ausdrücklich versionierte Fähigkeitenaushandlung. Kein vollständiger Unity-Adapter, Browser-Agent oder neuer Remote-Dienst wurde in diesem Schritt implementiert.

## Prüfung

`npm run test:clock` prüft künstliche monotone Zeit, verschiedene Raten, geplante und neutrale Eingaben, Einmalimpulse, Pause ohne Aufholen, Neustarts, Verifikation, Budgetgrenze, Überlastabbruch und einen echten lokalen Scheduler mit WebSocket-Tickmeldungen und REST-Timing. Eine Importgraphprüfung schützt die runtimeunabhängigen Module vor Node-/Browserkopplung.

`npm run test:reference` prüft mit den bekannten Referenzpfaden zusätzlich den unveränderten Oxyd-Timing-Adapter und den Bolo-Echtzeitwrapper gegen den ursprünglichen Replay-Prüfer. Die ursprünglichen fünf Oxyd-Uhrtests und acht Bolo-Integrationstests bestehen weiterhin. Der optionale Gymnasium-Teil in Bolo ist mangels installiertem Gymnasium übersprungen; die normalen Spiel- und Python-Prüfungen liefen.
