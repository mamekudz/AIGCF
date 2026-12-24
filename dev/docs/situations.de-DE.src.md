# Geteilte Situationen – Formatentwurf

Status: **`aigcf-situation/1-draft.1` bleibt ein vorläufiger Vertrag; Validator und lokaler Dateiimport sind ab AIGCF 0.36.0 implementiert.** Der Entwurf basiert auf AIGCF 0.35.1; Replay-Protokoll 0.2.0 und vorhandene Replays bleiben unverändert. Paket-, Replay-, Situations- und Abbildversion bleiben unabhängig. HTTPS-Auflösung, Restore und automatische Ausführung einer importierten Situation sind weiterhin offen.

## Implementierte lokale API ab 0.36.0

Node.js ab 22; Paketexporte `aigcf`, `aigcf/situation` und `aigcf/situation-file`. Keine neue REST-/MCP-/Python-Operation und kein automatischer Spielstart.

```javascript
import { ImportSituationFile, ValidateSituation } from "aigcf";

// Diese Pfade stammen ausschließlich aus der expliziten Dateiauswahl im Host.
const imported = await ImportSituationFile(selectedSituationPath, {
    replayPath: selectedReplayPath, // nur für kind: "file"; bei inline weglassen
    signal: abortController.signal // optional
});
// imported.replayVerified === false: Strukturprüfung ist keine Spielverifikation.
// Der Host kann anschließend mit seinem Adapter und Gate unabhängig prüfen:
const verification = await challenge.dispatch("verify", { replay: imported.replay });
if (!verification.valid) throw new Error("Replay verification failed");
```

`ValidateSituation(jsonTextOrUtf8Bytes, { replayBytes? })` liest nur String oder Uint8Array/Buffer, keine bereits geparsten Objekte. Dadurch bleiben doppelte Schlüssel erkennbar. Ergebnis: `{ situation, replay, target, sourceResolved, replayVerified: false, warnings }`. Es sind neue, isolierte Datenobjekte. Bei Inline wird das Replay strukturell geprüft. Bei externen Quellen bleibt `replay` zunächst `null` und `sourceResolved` false; Zielreferenz und Replaystruktur werden erst nach Übergabe passender `replayBytes` für `kind: "file"` geprüft. Datei-Hash und Länge werden vor dem JSON-Parsing kontrolliert. Fremde Replay-Felder im Adapterinhalt werden durch dessen Vertrag und `verify` geprüft, nicht durch einen erfundenen generischen Spielvertrag.

`ImportSituationFile(absolutePath, { replayPath?, signal? })` liest nur ausdrücklich übergebene absolute Dateipfade. Es verwendet niemals `replay.name` als Pfad, sucht keine Nachbardatei und lädt keine URL. Eine separat ausgewählte Datei darf umbenannt worden sein; Identität sichern Bytezahl und Hash. UNC-/Gerätepfade, relative Pfade, Verzeichnisse, überschrittene Größen und abgebrochene Importe werden abgelehnt. Vom Host ausdrücklich gewählte Dateisystemlinks werden wie normale Dateien behandelt; eine Einschränkung erlaubter Laufwerke/Mounts bleibt Hostaufgabe. Das Einlesen ist auch bei währenddessen wachsenden Dateien begrenzt. AbortSignal wird zwischen Leseabschnitten geprüft; bereits laufende Betriebssystem-I/O ist nicht sofort unterbrechbar.

HTTPS-Metadaten dürfen strukturell validiert werden; der Dateiimport lehnt `kind: "https"` mit `unsupported_situation_source` ab. URL-/DNS-/Redirect-Zugriffsprüfung und Download sind noch nicht implementiert. Der Validator bestätigt keine sichere Erreichbarkeit einer HTTPS-Adresse.

Optionale Abbildhülle und Datenlimits werden validiert. Korrekte Abbildbytes ergeben die Warnung `snapshot_restore_unavailable`; falsche Kodierung/Prüfsumme/Länge ergibt `snapshot_unusable`. Ein strukturell fehlerhaftes Abbild, unbekannte Hüllenfelder oder übergroße Daten führen zur Ablehnung des Imports. Kein Adapter wird für ein Abbild aufgerufen und keines gilt als restauriert oder spielsemantisch geprüft.

Der Import bestätigt weder Engine-Kompatibilität noch deterministischen Verlauf oder Abbildvertrauen. `verify`, Zielnachspielen, Gate und Adapterbudgets bleiben separate bestehende Schritte. Die Integrationstests führen sie ausdrücklich mit dem Rotationsadapter aus; ein normaler Import verändert oder öffnet keine Sitzung. Eine neue Sitzung allein garantiert nicht, dass fremde Adapter eigene Schritt-Caches umgehen.

Fehler werfen die vorhandene Klasse `Invalid`. Implementierte Codes: `invalid_situation`, `invalid_situation_json`, `invalid_situation_path`, `unsupported_situation_format`, `unsupported_situation_source`, `situation_limit`, `replay_file_required`, `unexpected_replay_file`, `replay_source_unavailable`, `replay_integrity_mismatch`, `incompatible_replay`, `invalid_situation_target`. Abbruch erhält den AbortSignal-Fehler. Ablehnungen erzeugen keine Schreiboperationen und enthalten keine lokalen Pfade.

## Zweck und Grenze

Eine Situation verbindet ein unverändertes AIGCF-Replay mit einer eindeutigen Zielposition und deren Beobachtungsdigest. Ein optionales Abbild ist eine Beschleunigung. Die gemeinsame Hülle beschreibt Identität, Bezug und Prüfung; Spielserialisierung und Importoberfläche bleiben beim Adapter. `scan` und `regions` bleiben ebenfalls beim Adapter.

Entwurf 1 unterstützt nur deterministisch nachspielbare Einzelspieler-Replays mit `division.clock: "steps"` und `division.policy: "practice"`. Echtzeit, Mehrspieler und beliebige native Diagnosejournale sind nicht automatisch kompatibel. Ein anderer Renderer oder eine andere Engine wird nicht allein durch denselben Spielnamen kompatibel. Kein Anspruch auf allgemeine Gleichheit zwischen Engines.

## Hülle und Felder

Alle Daten sind JSON; UTF-8 ohne BOM, keine doppelten Objektschlüssel, keine nichtendlichen Zahlen. Unbekannte Pflichtformate oder unbekannte Hüllenfelder werden abgelehnt. Ganzzahlen liegen zwischen 0 und `Number.MAX_SAFE_INTEGER`; Ausnahmen stehen unten. Keine JavaScript-Ausdrücke oder ausführbaren Klassen.

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `format` | ja | Exakt `aigcf-situation/1-draft.1` |
| `replay` | ja | Genau eine der unten beschriebenen Quellen |
| `target` | ja | Versuch, Takt, Logposition und Beobachtungsdigest |
| `snapshot` | nein | Optionales Abbild genau an der Zielposition |

Die maßgebliche Identität kommt aus dem Replay: `version`, vollständige `division` einschließlich `game`, `engine`, `renderer`, `inputProfile`, sowie `spec`. Keine zweite überschreibbare Saat, Spielversion oder Einstellung in der Hülle. Adapter müssen Änderungen an Spielcode, Assets oder relevanter Konfiguration über eine passende Engineidentität beziehungsweise aufgezeichnete Spec/Eingaben unterscheidbar machen. Ein Anzeigename allein genügt nicht.

### Replayquelle

- Inline: `{ "kind": "inline", "value": <vollständiges exportiertes Replay> }`.
- Datei: `{ "kind": "file", "name": "replay.json", "bytes": 1234, "sha256": "<64 kleine Hexziffern>" }`. `name` ist nur ein einzelner Dateiname ohne Pfadseparator, `..` oder Laufwerksangabe. Der Empfänger wählt die Datei ausdrücklich aus; keine automatische Suche auf seinem Rechner.
- HTTPS: `{ "kind": "https", "url": "https://example.org/replay.json", "bytes": 1234, "sha256": "<64 kleine Hexziffern>" }`. Die Adresse muss direkt Replay-JSON liefern. Eine HTML-Freigabeseite benötigt manuellen Download und Dateiimport, keinen besonderen OneDrive-Parser.

`bytes` zählt die tatsächlichen UTF-8-Dateibytes; `sha256` ist SHA-256 über genau diese Bytes, vor JSON-Parsing. HTTP-Content-Encoding wird zuerst vom HTTP-Client dekodiert. Ein anderes Einrücken oder andere Zeilenenden ändern die Dateiidentität. Beim Erzeugen UTF-8/LF bevorzugen, beim Import nicht vor der Hashprüfung normalisieren. Die Datei enthält ein Replay, keine weitere Situation oder Weiterverweiskette.

Inline hat bewusst keinen zweiten Datei-Hash: eingebettetes JSON besitzt keine dauerhaft erhaltene äußere Dateiformatierung. Seine Spielkorrektheit wird genauso durch `verify` geprüft. Eine Prüfsumme bestätigt Datenintegrität, nicht Absender oder Vertrauenswürdigkeit.

### Eindeutiges Ziel

`target` besitzt ausschließlich:

```json
{
  "attempt": 1,
  "tick": 600,
  "logIndex": 27,
  "digest": {
    "profile": "aigcf-observation-json/0.2.0",
    "value": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
  }
}
```

Dieses isolierte Beispiel zeigt Feldformen, keinen echten Nachweis. Vollständige, tatsächlich nachgespielte Beispiele liegen unter [examples/situations](examples/situations/inline.situation.json).

- `attempt` ist 1-basiert: 1 plus die Anzahl der `reset`-Einträge vor `logIndex`.
- `logIndex` ist 0-basiert und bezeichnet zwingend einen `observe`-Eintrag, keinen Zeitpunkt innerhalb eines `step`-Blocks.
- `tick` muss dem `tick` dieses Eintrags entsprechen und beim Nachspielen erreicht werden. Die Situation steht unmittelbar nach diesem `observe`. Das ist ein Simulationstakt, keine Millisekunde und nicht die Summe der Takte aller Versuche.
- `digest.value` muss dem `digest` des bezeichneten Eintrags entsprechen. Das Profil benennt die vorhandene Berechnung: SHA-256 über UTF-8 von `JSON.stringify(observation)` (bei String-Beobachtung über den String selbst), genau wie `hash` in `src/protocol.mjs`. **Keine Schlüsselsortierung oder neue Kanonisierung.** Das Profil ist ein vorgeschlagener Name für bestehendes Verhalten, kein bereits exportiertes API-Symbol.
- Ein Beobachtungsdigest ist kein vollständiger Spielzustandsnachweis. Ausgelassene Timer, Zufallszustände oder Objekte werden dadurch nicht bewiesen. Gleiches Verhalten nach einem Restore benötigt zusätzlich Folgeprüfungen.

Empfohlener Export: Ziel erreichen, `observe`, dann `export`. Ein längeres unverändertes Replay darf ebenfalls auf einen früheren `observe` zeigen. `verify` prüft dann das ganze Replay, nicht nur den Zielpräfix. Fehlt bei einem gewünschten Takt ein `observe`, muss der Erzeuger einen neuen gültigen Lauf bis dorthin aufzeichnen und exportieren. Log, `result` und `final` nicht von Hand abschneiden oder umschreiben. Das Aufteilen von Eingabeblöcken ist Adapterwissen und wird hier nicht erfunden.

## Optionales Zustandsabbild

`snapshot` besitzt ausschließlich:

```json
{
  "format": "example-game/checkpoint/1",
  "data": {
    "encoding": "base64url",
    "bytes": 3,
    "sha256": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "value": "YWJj"
  }
}
```

Das Beispiel enthält nur die Bytes `abc`, **kein ladbares Spielabbild**. Base64url ist ungepaddet und kanonisch; Hash und Länge beziehen sich auf die dekodierten Bytes. Keine Kompression in diesem Entwurf. Die Spielbytes und deren vollständiges Schema gehören dem benannten, bereits lokal installierten Adapter. Formatnamen lösen niemals Downloads oder Codeausführung aus.

Das Abbild gehört ausschließlich zum Ziel der umgebenden Hülle und zum Replaypräfix bis einschließlich `target.logIndex`. Ein Importer bindet seinen Cache an das unveränderte Replay, den Zielindex und die vollständige Engine-/Profilidentität, nicht nur an Saat oder Takt. Ein kopiertes Abbild mit passendem Beobachtungsdigest ist dadurch noch nicht als korrekt bewiesen.

Erforderlicher Inhalt: sämtliche zukünftiges Spielverhalten bestimmenden Objekte, Zufallsströme, Timer, Warteschlangen, Eingabefilter, gehaltene Tasten und ausstehende Aktionen an einer festen Taktgrenze. Der genaue Binär-/JSON-Aufbau ist adapterspezifisch. Rendererzustand muss entweder enthalten oder für das ausgewählte Profil nachweislich entbehrlich sein.

Ein fremdes Abbild ist zunächst **ungeprüft**. Standardpfad bleibt das Nachspielen; ein späterer geprüfter Schnellpfad braucht eine separat abgenommene Restore-Integration mit Replaypräfix und Frameworkzustand. `Run.state`, Verlauf, Versuche und Zähler dürfen nicht hinter dem Framework zurückgesetzt werden. Gate-Rechte und Sicherheitsbudgets stammen vom Empfänger und dürfen nicht aus einem Abbild übernommen oder durch Restore erneuert werden. Für Importprüfungen eigene begrenzte Sitzung verwenden, nicht die laufende Partie mutieren.

Unbekanntes oder fehlerhaftes optionales Abbild: Hinweis anzeigen und vom Replay nachspielen. Keine stille Behauptung, das Abbild sei geprüft. `verify` muss in einer frischen Sitzung ohne importierte Abbilder oder zwischengespeicherte Schrittergebnisse nachrechnen. Die aktuelle Kernimplementierung öffnet eine neue Sitzung, garantiert aber allein noch nicht, dass ein Adapter seine eigenen Caches umgeht; dieser Modus muss vor einer Implementierung ausdrücklich abgesichert werden.

## Links und lokaler Dateiaustausch

Vorgeschlagene Linkform:

```text
https://example.org/game/#aigcf-situation=<base64url(UTF-8(JSON der Hülle))>
```

Keine Kompression, keine Zugangsdaten, kein automatisch gestarteter lokaler Dienst. Die Zielseite und ihr Routing gehören zum Host, nicht zu AIGCF. Ein Link enthält dieselbe Hülle wie eine `.situation.json`-Datei. Für lange Replays verwendet die Hülle `kind: "https"`; Ziel und Dateiintegrität bleiben im Link. Der Empfänger bestätigt Download und Import. Eine Datei mit `kind: "file"` bleibt ebenfalls teilbar, benötigt aber die zusätzliche Auswahl der Replay-Datei.

Ein Einfügefeld darf dieselben Links oder eine vollständige Hülle annehmen. Reine Berichte sind ausdrücklich nicht importierbar. Der Importer darf weder alte spielspezifische Links noch beschreibende Texte automatisch als dieses Format interpretieren.

Vorläufige Austauschgrenzen: Link höchstens 8192 UTF-8-Bytes, JSON-Hülle höchstens 2 MB, externe Replay-Datei höchstens 16 MB, dekodiertes Abbild höchstens 1 MB, JSON-Verschachtelung höchstens 64 Ebenen. 1 MB = 1024 × 1024 Byte. Größere Hüllen als Datei teilen; größere Daten benötigen ein später abgestimmtes Profil. Grenzen gelten schon beim Einlesen und Dekodieren. Adapter-/Gate-Limits für Takte, Ereignisse und Beobachtungen gelten zusätzlich. Grenzwerte sind Entwurfsentscheidungen, keine gemessenen Messenger-Garantien.

HTTPS-Import: keine URL-Zugangsdaten, keine impliziten Cookies/Authorization-Header, keine lokalen/privaten/Loopback-/Link-local-Ziele, keine unkontrollierten Redirects. Ein Host muss Zielprüfung einschließlich DNS/Redirects und Downloadlimits implementieren; sonst bietet er nur den manuellen Dateiimport an. Keine Server-Proxyfunktion aus dem Link ableiten. Browser benötigen passende CORS-Freigaben. Abgelaufene Freigabe, fehlendes Netz oder HTML statt JSON führen zum Dateiimportangebot. Freigabe-URLs können selbst Zugangsrechte tragen: nicht in öffentliche Beispiele oder Logs übernehmen.

## Import- und Prüfablauf

1. Hülle begrenzt lesen, Format und Feldformen prüfen; unbekannte Version ablehnen, bestehende Sitzung unverändert lassen.
2. Replayquelle nach Bestätigung auflösen. Bei Datei/HTTPS Bytezahl und SHA-256 prüfen, dann streng als JSON lesen. Kein rekursives Laden.
3. Replayversion, vollständige Identität, Schritt-/Practice-Profil und Adapterkompatibilität prüfen. Exakte Gleichheit eines Hashes erlaubt keine automatische Engineinstallation.
4. Zielreferenz statisch prüfen: Index gültig, `observe`, Versuch aus Resetverlauf, Tick und Digest stimmen überein.
5. Replay in einer frischen Sitzung unabhängig mittels bestehendem `verify` prüfen. Bei Fehler keine exakte Situation anbieten; Diagnose oder Bericht weiterhin anzeigen.
6. In einer zweiten isolierten Sitzung alle Ereignisse bis einschließlich Ziel nachspielen. Tatsächlichen Tick und Beobachtungsdigest vergleichen, dann pausiert bereitstellen. Keine Einträge nach dem Ziel ausführen. Gate-/Importbudget und Abbruch bleiben wirksam.
7. Abbild nur unter der oben beschriebenen zusätzlichen Restore-Abnahme verwenden. „Replay verifiziert“, „Zielbeobachtung bestätigt“ und „Abbild validiert“ sind getrennte Aussagen. Weiterlaufgleichheit wird separat getestet.

Weitere vorgesehene Fehlerklassen für den späteren vollständigen Ablauf: `unsupported_situation_format`, `situation_limit`, `replay_source_unavailable`, `replay_integrity_mismatch`, `incompatible_replay`, `invalid_situation_target`, `replay_verification_failed`, `situation_digest_mismatch`. Ein optionales `snapshot_unusable` darf zum Nachspielpfad führen. Der API-Abschnitt oben unterscheidet bereits implementierte Codes von späteren Verifikations-/Ausführungsfehlern.

## Abnahme vor Implementierung/Freigabe

- Inline, Datei und HTTPS ergeben dieselbe Zielbeobachtung; UTF-8/LF-Dateihash und Base64url-Rundlauf prüfen.
- Zwei Versuche mit gleichem Takt eindeutig unterscheiden; Ziele vor/nach Reset, Takt 0, längeres Replay und terminaler Zustand abdecken.
- Falschen Index, fehlendes `observe`, veränderte Eingaben, Digest, Engine, Profil, Bytezahl, Hash und unbekannte Formatversion ablehnen.
- Externe Quellen: CORS, HTML-Freigabeseite, fehlende Datei, Redirect, gesperrtes Ziel, Abbruch, Übergröße und ungültiges JSON prüfen.
- Abbild: nicht unterstütztes Format, beschädigte Bytes, falsches Präfix und scheinbar gleiche Beobachtung mit abweichendem verborgenen Zustand prüfen. Frische Verifikation darf nie den Abbildcache verwenden.
- Restore und Nachspielen mit identischen Folgeeingaben über mehrere Kontrollpunkte vergleichen, einschließlich Zufall, Timer und Eingabefilter. Rechte/Budgets und laufende Sitzungen bleiben erhalten.

## Stand dieses Entwurfs

Beispiele werden mit dem vorhandenen unabhängigen Rotationsadapter erzeugt und mit AIGCF 0.35.1 nachgespielt. Das demonstriert Replay-/Zielbindung, keinen implementierten Situationsimporter. Strenger JSON-Parser, Validator und lokaler Dateileser sind inzwischen implementiert. Öffentliche Transportoperationen, HTTPS-Resolver, Oberfläche, automatisches Zielnachspielen und Restore-Schnittstelle bleiben getrennte Implementierungsaufgaben. Keine Übersetzung oder Veröffentlichung; lokale Paketversion 0.36.0.

## Ausgeführte Entwurfsprüfung

`node dev/tools/situation-draft-check.mjs` prüft die drei gespeicherten Beispiele. Mit `--write` werden sie ausschließlich aus dem unveränderten Rotationsadapter neu erzeugt; eine feste Testuhr hält sie reproduzierbar. Die HTTPS-Adresse verwendet absichtlich `example.org` und ist kein bereitgestellter Download.

Bestanden: vollständige Replayverifikation, Nachspielen bis zum Ziel im zweiten Versuch, erneute Verifikation des regulär exportierten Zielpräfixes, Inline-/Datei-/HTTPS-Metadatenvergleich, Base64url-Rundlauf, Ablehnung falscher Versuchsnummer/Logposition/Digest sowie Erkennung manipulierter Eingaben. Zusätzlicher Byte-Hashcheck erkennt einen angehängten Zeilenumbruch. Snapshot-Beispielbytes und vorhandene Beobachtungsberechnung wurden gegengeprüft.

Nicht ausgeführt: HTTPS-Download, Browseroberfläche, vollständiger Hüllenvalidator, Zustandsabbild-Restore, Cross-Engine- oder neue Plattformabnahme. Die Prüfhilfe ist keine öffentliche Import-API und prüft nur die dokumentierten Fixtures.

## Implementierungsprüfung

`npm run test:situation` prüft den Paketexport, Inline-/Dateiimport, unabhängige Replayverifikation und Nachspielen bis zum Ziel im zweiten Versuch. Bestehende Sitzungen bleiben unverändert. Gegenproben umfassen ungültige Zielreferenzen, unbekannte Versionen/Quellen, falsche Profile, doppelte Schlüssel (auch mit Unicode-Escapes), ungültiges UTF-8/BOM, übergroße/tief verschachtelte Daten, Datei-Integrität, explizite Pfadauswahl, Abbruch, HTTPS-Ablehnung und optionale Abbildwarnungen. Manipulierte Eingaben oder falsche Engineidentität können strukturell korrekt sein und werden erst durch `verify` zurückgewiesen. Die Suite ist auch in `npm run test:challenge` und `npm test` enthalten.

Lokale Abnahme 0.36.0 auf Windows/Node 22.19.0: Build und Taskregistrierung erfolgreich; vollständige Testsuite 152 Fälle, 144 bestanden, 0 Fehler, 8 mangels externer Bolo-/Browser-/Testpaketkonfiguration übersprungen. Alle acht neuen Situationstestgruppen ausgeführt. Kein HTTPS-/Restore-/Mac-/Linux-Nachweis.
