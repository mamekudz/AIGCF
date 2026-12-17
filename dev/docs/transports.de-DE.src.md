# Lokale REST-, WebSocket- und MCP-Schnittstellen – AIGCF 0.4.0

## Gemeinsamer Dienst

`Listen`, `Proxy` und `Stdio` übernehmen die entsprechenden Module aus OxydClassics. Alle Spieloperationen laufen durch den gemeinsamen Dispatcher und sein `Gate`. Sitzungen gehören zum Dienst, nicht zu einer einzelnen Verbindung. Ein MCP-Client kann deshalb eine per REST angelegte Sitzung beobachten und steuern. Dieser Einführungsbericht beschreibt 0.4.0. Seit 0.8.0 nutzen die Spielprojekte AIGCF über kompatible Fassaden; siehe [aktuellen Überblick](../../docs/ai/ARCHITECTURE.md).

Die damalige Paketversion war 0.4.0; die kompatible Replay-/Vertragsversion bleibt 0.2.0. Das gilt auch für die aus der Referenz übernommenen MCP-Servermetadaten. Benötigt werden Node.js ab 22 und das über die Lockdatei installierte Laufzeitpaket `ws` 8.18.3. Es werden keine Spielengine, Browserautomatisierung oder privaten Servereinstellungen importiert.

## Dienst starten und stoppen

Das folgende Beispiel kann im Projektstamm als `.mjs` ausgeführt werden. Es nutzt ausschließlich den unabhängigen Testadapter und beendet den Dienst nach der Beispielanfrage.

```js
import { Listen, Gate, Contract, PRACTICE } from "aigcf";
import { Rotation, DESCRIPTOR, SPEC } from "./dev/tests/fixtures/rotation.mjs";

const { api, registry } = Contract(DESCRIPTOR);
const gate = new Gate(registry, { enabled: PRACTICE });
const service = await Listen({ adapter: new Rotation(), api, gate });
try {
    const response = await fetch(service.url + "/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SPEC)
    });
    if (!response.ok) throw new Error(await response.text());
    console.log(await response.json());
} finally {
    await service.close();
}
```

`port: 0` ist der Standard und lässt das Betriebssystem einen freien Port wählen. Der tatsächliche Endpunkt steht in `service.url`. Ein ausdrücklich gewählter Port kann über `port` übergeben werden. Ein belegter Port führt zu einem Fehler und räumt den angelegten Dispatcher sowie die Listener auf. Der Import allein startet keinen Dienst.

`service.close()` ist wiederholt aufrufbar, entzieht Berechtigungen, beendet Verbindungen, schließt Sitzungstreiber und gibt den Port frei. Ein optional über `dispatcher` übergebener Dispatcher wird ebenfalls beim Schließen des Dienstes geschlossen. Für das Aussetzen des Spielzugriffs bei weiter laufendem Listener `gate.stop()` verwenden; der Betreiber kann anschließend einzelne Gruppen mit `gate.change(group, true)` erneut freigeben. Clients können sich keine Rechte gewähren.

## REST

Der Dienst bindet ausschließlich an `127.0.0.1`. Der Host-Header muss zum tatsächlichen Port passen; Browser-Origin-Header werden entsprechend dem bisherigen lokalen Vertragsmodell abgewiesen. Es gibt keine öffentliche Netzwerkfreigabe und keinen eingebauten Anmeldedienst.

| Methode und Pfad relativ zu `service.url` | Zweck |
| --- | --- |
| `GET /commands.json`, `GET /openapi.json` | Operationsregister und OpenAPI |
| `GET /catalog`, `GET /capabilities` | Inhalte und Fähigkeiten |
| `POST /sessions` | Sitzung anlegen |
| `POST /sessions/{id}/observe`, `/step`, `/reset`, `/predict` | Spieloperationen |
| `GET /sessions/{id}/result`, `/export` | Ergebnis und Replay |
| `POST /verify`, `POST /report` | Replay prüfen und Übungsbericht erzeugen |
| `DELETE /sessions/{id}` | Sitzung schließen |

POST-Inhalte sind JSON; Sitzungs-IDs kommen ausschließlich aus dem Pfad, nicht zusätzlich aus dem Body. Fehlgeschlagene Anfragen liefern maschinenlesbare Fehlercodes, beispielsweise `invalid_json`, `unknown_path` oder `group_disabled`. Die Schnittstelle übernimmt die HTTP-Statuskonvention der Referenz: 400 für ungültige Anfragen, 500 für unerwartete Enginefehler. Bei abgebrochenen oder übergroßen Übertragungen kann die Verbindung beendet werden.

## WebSocket

Der Endpunkt ist `ws://127.0.0.1:<port>/v1/ws`. Anfrage und Antwort behalten das bisherige Format:

```json
{"id":1,"op":"observe","args":{"id":"<session-id>"},"watch":true}
```

Die Antwort enthält dieselbe ganzzahlige Anfrage-ID sowie `result` oder `error`. `watch: true` bei `observe` aktiviert Tick-Nachrichten dieser Sitzung; `watch: false` beendet sie. Nach einem Schritt oder Neustart können Nachrichten wie `{"event":"tick","tick":1,"status":"won"}` eintreffen. Sie haben keine Anfrage-ID. Berechtigungsentzug beendet auch bestehende WebSocket-Verbindungen und ihre Abonnements.

Übernommene Grenzen: 4 MB je HTTP-Body bzw. WebSocket-Nachricht, acht WebSocket-Verbindungen, acht gleichzeitig ausstehende Nachrichten pro Verbindung und 40 Anfragen pro Sekunde und Verbindung. Zusätzlich gelten gemeinsame Operations- und Beobachtungsbudgets. Der MCP-Proxy wiederholt nach Verbindungsabbruch keine Spieloperation automatisch.

## MCP über stdio

`Stdio` stellt die vorhandenen JSON-RPC-Methoden bereit: `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, `prompts/list` und `prompts/get`. JSON-RPC wird zeilenweise über stdin/stdout übertragen. stdout bleibt ausschließlich dem Protokoll vorbehalten. Beobachtungs-PNGs erscheinen als Bildinhalt, strukturierte Spielinformationen als `structuredContent`. Spiel-/Berechtigungsfehler werden als Tool-Ergebnis mit `isError: true` gemeldet.

Eine separate MCP-Brücke für einen bereits laufenden Dienst wird so aufgebaut:

```js
import { Contract, Proxy, Stdio } from "aigcf";
import { DESCRIPTOR } from "./dev/tests/fixtures/rotation.mjs";

const { tools, registry } = Contract(DESCRIPTOR);
const challenge = Proxy(Number(process.env.AIGCF_PORT));
await Stdio({
    challenge,
    prefix: DESCRIPTOR.prefix,
    tools,
    resources: [{
        uri: "rotation://commands",
        name: "Command schemas",
        mimeType: "application/json",
        text: JSON.stringify(registry)
    }],
    prompts: []
});
```

`AIGCF_PORT` ist in diesem Beispiel explizit auf den tatsächlichen Dienstport zu setzen. `Proxy` erfindet keinen Standardport. Ressourcen und Prompts kommen vom Adapter bzw. Betreiber; Oxyd-Spielregeln werden nicht allgemein übernommen. EOF beendet die Brücke und ihre Verbindung, nicht den gemeinsamen Dienst oder dessen Sitzungen. Bei direkter Übergabe eines eigenen `Challenge` statt eines Proxys schließt `Stdio` diesen am Ende. Für eingebettete Nutzung können `input` und `output` als Streams übergeben werden.

Der Proxy verwendet `/v1/mcp-ws`. Dieser Pfad bleibt aus Kompatibilitätsgründen erhalten, ist aber die interne WebSocket-Verbindung zwischen stdio-Brücke und Dienst. Er verwendet das oben beschriebene Operationsformat und ist **kein eigenständiger standardisierter MCP-WebSocket-Transport**. MCP Streamable HTTP, OAuth und entfernte Bereitstellung sind nicht Bestandteil dieser Übernahme.

## Prüfung und Kompatibilität

`npm run test:transport` prüft echte Loopback-HTTP-/WebSocket-Verbindungen und einen MCP-Unterprozess: gemeinsamer Sitzungszustand, Discovery, Bild-/Fehlerausgaben, Abonnements, Eingabeprüfung, Anfragegrenzen, Widerruf, Wiederverbindung, EOF, Portfreigabe und fehlgeschlagenen Serverstart. `npm test` führt diese Tests gemeinsam mit den bisherigen Kern- und Projektprüfungen aus.

`npm run test:reference` verwendet die in der Migrationsdokumentation beschriebenen Umgebungsvariablen. Es prüft zusätzlich Original-Proxy gegen AIGCF-Dienst sowie AIGCF-Proxy gegen Originaldienst. Mit `AIGCF_BOLO_ROOT` wird der echte Bolo-Adapter auch über REST und die MCP-WebSocket-Brücke geprüft. Herkunft und Prüfsummen aller drei übernommenen Module stehen in `dev/migration-source.json`.

Die ausgewählten ursprünglichen Oxyd-MCP-Tests und alle acht Bolo-Integrationstests wurden unverändert erfolgreich ausgeführt. Die optionale Gymnasium-Prüfung in Bolo wurde mangels installiertem Gymnasium übersprungen; die Python-SDK-Prüfung selbst bestand. Ein vollständiger Test sämtlicher Oxyd-Spielvarianten ist damit nicht behauptet.

Die öffentliche README und das Handbuch bleiben bis zum vorgesehenen Übersetzungs-/Veröffentlichungsschritt auf ihrem letzten übersetzten Stand. Die deutschen Pflegequellen dokumentieren den neuen Entwicklungsstand; Vergleichsstände wurden nicht vorgezogen.

## Robustheit und Diagnose ab 0.18.0

`Proxy(port, open?, { timeoutMs: 30000 })` begrenzt sowohl den Verbindungsaufbau als auch danach jede Antwortwartezeit auf standardmäßig 30 Sekunden. Beispiel: `Proxy(port, undefined, { timeoutMs: 120000 })` für ausdrücklich längere lokale Berechnungen. `timeoutMs` ist eine positive ganze Zahl bis 2147483647. Beim Ablauf wird die betreffende Verbindung geschlossen; alle dort offenen Aufrufe werden mit `timeout` abgewiesen, Timer und Warteslots freigegeben. Ein neuer ausdrücklicher Aufruf kann eine neue Verbindung öffnen. Es gibt keine automatische Wiederholung: Eine bereits gesendete Aktion könnte serverseitig ausgeführt worden sein, obwohl ihre Antwort ausblieb. Der Timeout macht eine solche Aktion nicht rückgängig. Veraltete Nachrichten einer alten Verbindung werden ignoriert.

Die URL muss ausdrücklich `127.0.0.1` verwenden, beispielsweise `http://127.0.0.1:PORT/v1`. `localhost` wird wegen des geprüften Host-Headers mit `local_clients_only` abgewiesen, selbst wenn es auf Loopback auflöst. Ebenso bleiben Browser-Origin-Header unzulässig; diese Grenze wird durch die neue Diagnose nicht gelockert.

`Stdio` meldet in `serverInfo.version` standardmäßig die AIGCF-Paketversion. Ein Host kann seine eigene Implementierungsversion als `serverVersion` übergeben. Davon unabhängig sind die ausgehandelte MCP-Version in `protocolVersion` und die Replay-/Vertragsversion 0.2.0. `Gate.change()` unterscheidet nun `unknown_group` (unbekannter Gruppenname) von `sealed_profile` (Änderung einer bekannten Gruppe in einem versiegelten Profil).
