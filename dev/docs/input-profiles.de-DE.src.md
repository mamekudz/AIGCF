# Spielbezogene Eingabeprofile und natürliche Steuerung

Stand: 17.12.2026, AIGCF 0.21.0 und OxydClassics 1.23.0, lokal und unveröffentlicht. Quelle: Nutzerauftrag und Präzisierungen dieses Datums. „Realistisch“ bedeutet hier **natürlich wirkend**, nicht statistisch nachgewiesene menschliche Leistungsfähigkeit. Keine absichtlichen Fehler, Zufallszitterbewegungen oder künstliche Änderung der Spielphysik.

## Vertrag und Zuständigkeit

Der Agent liefert eine Eingabeabsicht. Eine vom Spielbetreiber gewählte, versionierte Eingabeschicht begrenzt diese vor der unveränderten Engine. Das Spiel definiert Einheiten, Kanäle, Tickdauer, Grundwerte und unterstützte Eingabearten. AIGCF stellt reine Rechenbausteine bereit; Oxyd-Mauswerte sind keine Vorgabe für Bolo, Unity oder Unreal.

`src/input-limits.mjs` enthält `AnalogAxis`, `DigitalButton`, `WheelInput`, `TouchContact`, `InputPreset` und `ProposeInputProfile`, auch über `aigcf/input-limits` erreichbar. Der Adapter ruft sie genau einmal pro tatsächlichem Simulationstick auf. Beobachtung, Netzwerkaufrufe und Renderframes dürfen das Eingabebudget nicht voranschieben. Stapelung von 100 Ticks und 100 einzelne Tickaufrufe müssen dieselbe Folge erzeugen. Keine zusätzliche Engine-Uhr.

| Eingabe | Eigene Begrenzungen | Semantik |
| --- | --- | --- |
| Maus / Trackball | Vektorbetrag pro Sekunde, Änderung dieses Vektors pro Sekunde, kurze Antwortzeit | Relative Einheiten pro Tick zuerst mit Hz in eine Rate umrechnen; Ergebnis wieder durch Hz teilen. Diagonale erhält keinen zusätzlichen Betrag. Kein Vorrat abgewiesener Impulse. |
| Joystick / Analogstick | Maximale Auslenkung, Auslenkungsänderung pro Sekunde, eigene Antwortzeit | Absolute Achse; keinesfalls wie relative Mausdeltas aufsummieren. „Übernatürlich“ erweitert nicht die physische Vollauslenkung über 1. |
| Mausrad | Ganzzahlige Schritte pro Ereignis/Tick und Mindestintervall | Eigener diskreter Impulskanal. Überschuss verwerfen; kein späteres Nachscrollen und keine analoge Nachlaufglättung. Eine feiner aufgelöste Radachse benötigt ein eigenes Spielprofil. |
| Tasten / Buttons / digitales Steuerkreuz | Mindesthaltezeit bis Keyup und Mindestfreigabezeit bis erneutem Keydown, jeweils pro Taste | Keine analoge Glättung. Verschiedene Tasten haben getrennte Zustände. Autorepeat ist kein neuer physischer Keydown. Für reine Klick-/Aktions-APIs gilt ein Wiederholintervall aus beiden Zeiten; fehlende Keyup-Zeiten werden nicht erfunden. |
| Touch | Kontaktwechsel wie Buttons, Bewegungsrate und deren Änderung je Kontakt | Erster Kontakt setzt seinen Ausgangspunkt; danach begrenzte Bewegung. Spiel legt Koordinatenraum, zulässige Positionen und Zahl der Kontakte fest. Gesten, Druck und Neigung sind zusätzliche explizite Kanäle, keine bereits implementierten Spielaktionen. |

`AnalogAxis.Step(x,y,seconds)` gibt den begrenzten Vektor zurück. `DigitalButton.Step(down,tick)` liefert den zugelassenen Zustand; `Pulse(tick)` ist die Alternative für momentane Aktions-APIs. Diese beiden Betriebsarten nicht für denselben Kanal mischen. `WheelInput.Step(steps,tick)` gibt zugelassene Schritte zurück. `TouchContact.Step({down,x,y},tick)` verwaltet genau einen Kontakt. Ein Adapter muss alle Kontakte und Tasten selbst erlauben und validieren; eine Eingabe darf keine beliebig vielen neuen Kanäle anlegen.

Alle Grenzen beziehen sich auf Simulationszeit. Sekunden werden für digitale Intervalle mit `ceil(seconds * Hz)` auf ganze Ticks aufgerundet. Verbotene Übergänge werden nicht als Warteschlange gespeichert. Ein erneuter Versuch im nächsten Tick wird gegen denselben Zustand geprüft. Pause, Stop, Sitzungsende, Kontrollentzug und Neustart brauchen eine ausdrückliche Rücksetzung: keine alten Impulse oder gehaltenen Tasten nach Wiederaufnahme. Stop darf sofort neutralisieren, auch wenn dies die normale Änderungsgrenze überschreitet.

## Vektor statt unabhängiger Achsen

Am 17.12.2026 erneut gegen Code und Rotationstests geprüft: `AnalogAxis` begrenzt bereits sowohl den Betrag des Zielvektors als auch den Betrag seiner Änderung, nicht X und Y einzeln. Für isotrope zweidimensionale Steuerung bleibt dies die gewählte Variante. Bei Achsenlimits ±L wäre diagonal der Betrag √2·L möglich (rund 41 % mehr); komponentenweises Abschneiden verändert zudem beispielsweise die Richtung von (3,1) zu (1,1). Radiales Skalieren erhält dagegen das Verhältnis 3:1. Die Änderungsgrenze gilt auch bei Richtungswechseln für den gesamten Differenzvektor.

Die Berechnung lautet: Ziel `t = u · min(1, M / |u|)` (Nullvektor gesondert), danach `v_neu = v + α(t−v)` mit `α = min(1−exp(−dt/τ), A·dt/|t−v|)`; bei τ=0 entfällt die exponentielle Verzögerung. Das ist eine deterministische Steuerhülle, kein vollständiges physikalisches Modell von Hand, Stick oder Trackball. Insbesondere Eingabeantwortzeit nicht mit Wahrnehmungs-/Entscheidungsreaktionszeit verwechseln.

Voraussetzung ist ein gemeinsamer Maßstab beider Komponenten. Touchpositionen auf nicht quadratischen Flächen nicht unabhängig durch Breite und Höhe normieren, wenn das Limit gleiche physische/visuelle Strecken meinen soll: beide Achsen erst in denselben Längenmaßstab überführen. Eine kalibrierte Ellipse ist bei belegten unterschiedlichen Achseneinheiten möglich, derzeit jedoch nicht implementiert. Geräte mit quadratischem Anschlag, unabhängige Pedale und eindimensionale Regler brauchen eigene Semantik; ein Kreislimit ist keine universelle Hardwarewahrheit.

### Touch ausdrücklich einbeziehen

Je deklarierter Kontakt-ID gelten vektorielle Geschwindigkeit, Geschwindigkeitsänderung und Antwortzeit sowie Mindesthalte-/Freigabezeiten. Der erste Kontakt verankert die Startposition; ein neuer Finger wird nicht quer über den Bildschirm hineingefahren. Fortgesetzte Bewegung wird begrenzt, Kontaktwechsel dürfen keine Umgehung durch ständig neue IDs erlauben. Der Adapter muss daher zusätzlich maximale Kontaktzahl, stabile IDs, gültige Fläche und ggf. ein gemeinsames Wiederaufsetzbudget festlegen. Diese aggregierten Regeln sind noch keine zentrale AIGCF-Laufzeitfunktion. Pinch-/Rotationsgesten aus den zugelassenen Kontakten ableiten; ein separates Gestenkommando darf die Limits nicht umgehen. Druck/Neigung bleiben eigene Kanäle. Kein synthetisches Zittern ergänzen.

Geprüft: Rotationsinvarianz, Richtung bei Sättigung, diagonale Touchbewegung samt Umkehr, unabhängige Kontakte und Wiederaufsetzintervall (`dev/tests/input-limits.test.mjs`). Eine Touch-Agentenbindung in Oxyd ist damit nicht behauptet.

## Presets

Das Spiel liefert sein Grundprofil an `InputPreset(gameProfile, name)`. Alle Presets enthalten getrennte Kanalparameter; die folgenden Faktoren dienen ausschließlich als nachvollziehbarer Ausgangspunkt. Einzelne Spielprofile dürfen andere, eigens versionierte Werte verwenden.

| Preset-ID | Deutscher Anzeigename | Bewegungsbetrag / Änderungsrate | Analoge Antwortzeit | Digitale Zeiten | Radmenge / Radintervall |
| --- | --- | --- | --- | --- | --- |
| `supernatural` | Übernatürlich | ×4 | ×0,25 | ×0,25 | ×4 / ÷4 |
| `fast` | Schnell | ×2 | ×0,5 | ×0,5 | ×2 / ÷2 |
| `natural` | Natürlich | ×1 | ×1 | ×1 | ×1 / ÷1 |
| `limited` | Eingeschränkt | ×0,65 | ×1,6 | ×1,6 | ×0,65 / ÷0,65 |
| `strongly_limited` | Stark eingeschränkt | ×0,35 | ×2,8 | ×2,8 | ×0,35 / ÷0,35 |

Stickauslenkung bleibt höchstens beim Spielmaximum; Radmengen bleiben ganzzahlig und mindestens ein Schritt. „Eingeschränkt“ bezeichnet die technische Steuerhülle, keine Diagnose oder Aussage über Menschen. „Übernatürlich“ ist ein benanntes, weiterhin begrenztes Experimentprofil. Ungefilterte Diagnose ist gesondert zu kennzeichnen und nicht automatisch mit ihm gleichzusetzen.

Weitere **vorläufige natürliche Startvorgaben**, noch keine Abnahme eines bestimmten Spiels:

| Kanal und vorausgesetzte Einheit | Vorschlag für `natural` |
| --- | --- |
| Stick, normierter Vektorbetrag 0–1 | Maximum 1; Änderung 8/s, also bei 60 Hz höchstens 0,133 pro Tick; Antwortzeit 40 ms |
| Mausrad, ganze Rastschritte | Höchstens 2 Schritte je akzeptiertem Ereignis; mindestens 60 ms Abstand; kein verzögertes Nachscrollen |
| Touch, Koordinaten auf eine Spielfläche von 0–1 normiert | Bewegungsrate höchstens 1,5/s, Änderung 8/s², Antwortzeit 60 ms; Kontakt mindestens 50 ms, Freigabe mindestens 80 ms; zunächst höchstens zwei vom Spiel deklarierte Kontakte |

Die Startwerte sind bewusst einzeln änderbar. Ein Rennspiel kann andere Stick-/Pedalraten brauchen als ein Kugelspiel, und eine Touchfläche im Weltmaßstab muss andere Einheiten definieren. Natürliche Wirkung in der jeweiligen Spielansicht entscheidet über die spätere Auswahl, nicht allein ein bestandenes Zahlenlimit.

## Konkreter Oxyd-Vorschlag und Umsetzung

OxydClassics 1.24.0 verwendet `oxyd-input/2`. Auf ausdrücklichen Nutzerauftrag vom 17.12.2026 entspricht der neue Standard `natural` exakt dem bisherigen `strongly_limited` aus Profil 1, einschließlich digitaler Zeiten. Gemeinsame AIGCF-Multiplikatoren bleiben unverändert; dies ist eine Oxyd-Kalibrierung.

| Preset | Maximaler Mausimpuls/Tick bei 35,6 Hz | Maximale Änderung/Tick | Antwortzeit |
| --- | ---: | ---: | ---: |
| supernatural | 56 | 7,865 | 42 ms |
| fast | 28 | 3,933 | 84 ms |
| natural | 14 | 1,966 | 168 ms |
| limited | 9,1 | 1,278 | 268,8 ms |
| strongly_limited | 4,9 | 0,688 | 470,4 ms |

Die physikalischen Eingabegrenzen des natürlichen Profils sind 498,4 Einheiten/s und 2492 Einheiten/s². Bei 70 Hz entsprechend 7,12 pro Tick und rund 0,509 Änderung/Tick. Buttons: mindestens 112 ms gehalten und 168 ms freigegeben; Tastatur: 112 ms und 224 ms. Die übrigen Presets skalieren diese Zeiten mit ihren bestehenden Digitalfaktoren. Die APIs führen Momentaktionen weiterhin über getrennte Pulse-Budgets aus.

Pflegequelle ist Oxyds `common/dev/analog-input.mjs`. Gemeinsame Rechenbausteine werden beim Build aus AIGCF kopiert und per SHA-256 nachgewiesen. Das historische Profil 1 bleibt fest eingefroren; vorhandene neun Vergleichsreplays werden mit unveränderten Metadaten nachgerechnet. Eine gepinnte Prüflaufzeit und eine explizite Liste kompatibler Enginekennungen verhindern beliebiges Umdeklarieren. Native bereits angewandte Replays bleiben ungefiltert. Zweispielerjournale wählen anhand ihrer vollständig geprüften alten Kennung die Profil-1-Bindung.

Dies ist eine vom Nutzer gewählte natürliche Bewegungswirkung, keine empirische Menschenmessung. Niedrigere Kraft und längere Antwortzeit können bekannte Botstrategien unbrauchbar machen: die vier früheren Lösungsnachweise und die Oxyd-2-Abschlussfixture bleiben ausdrücklich an Profil 1 gebunden. Keine unveränderte Spielstärke des neuen Standards behaupten. Neue Tests prüfen die exakte Gleichheit zwischen Profil-2-natural und Profil-1-strongly_limited einschließlich Tasten und verschiedener Taktraten.

Im lokalen Spiel stehen Presetauswahl und eine eigene Stärke von 0 bis 4 bereit. Änderungen pausieren die Partie und setzen den Controller zurück. Stärke 0 ist ungefilterte Diagnose, 1 der natürliche Ausgangspunkt. Die eigene Stärke skaliert analoge Grenzen invers und Antwort-/Tastenzeiten direkt; sie ist nicht identisch mit allen einzeln skalierten benannten Presets. Manuelle menschliche Mausbewegung im normalen Spiel bleibt original. Die Schicht wirkt auf lokale KI und externe Challenge-Eingaben, im Challenge-Mehrspieler auf beide API-Sitze. Physik, Bodenkräfte und Kollisionen bleiben unangetastet.

Betreiberkonfiguration vor Start eines lokalen Challenge-Dienstes:

```powershell
$env:OXYD_INPUT_PRESET = 'natural'
# Optional stattdessen eigene Stärke; für benanntes Preset diese Variable entfernen:
Remove-Item Env:OXYD_ANALOG_FACTOR -ErrorAction SilentlyContinue
```

`new Oxyd({preset:"limited"})` bzw. `new Oxyd({humanity:2})` und der zweite Parameter von `dualAdapter` konfigurieren den vertrauenswürdigen Host. Anfragende Bots erhalten kein Freigaberecht für unbegrenzte Eingaben. Oxyd bietet derzeit keine neue Rad-, Analogstick- oder Mehrfingergesten-API; deren getrennte Bausteine sind vorbereitet und getestet, konkrete Bindungen bleiben Aufgabe des jeweiligen Spiels.

## Replay- und Ergebnisvertrag

`adapter.inputProfile` wird als optionale `division.inputProfile` in AIGCF-Replays gespeichert: `id`, `kind`, `factor` und spielbezogene `parameters`. Basis- und erweiterter Vertrag akzeptieren es; die Prüfung verlangt Übereinstimmung mit dem aktiven Adapter. Die Protokollversion bleibt 0.2.0, profilfreie ältere Adapter behalten ihren Vertrag. Ältere AIGCF-Versionen müssen neue profilierte Aufnahmen nicht akzeptieren.

Oxyd protokolliert angeforderte API-Eingaben; Reenactment führt dieselbe Eingabeschicht aus. Beobachtungen und Zustandsdigests enthalten den Controllerzustand. Diagnosespuren und native lokale Aufzeichnungen enthalten tatsächlich angewandte Impulse. Native Replays spielen diese **nicht erneut durch den Filter**. Profilwechsel stehen in lokalen Aufnahmen unter `controlChanges`. Historische profilfreie Aufnahmen werden im getrennten Archivvergleich als ungefiltert nachgespielt; daraus entsteht keine ungefilterte Freigabe für neue Sitzungen. Alte Eingaben und Referenzstände bleiben unverändert.

## Einstellungen aus Replaydaten

Implementiert ist ein lokaler, schreibfreier Vorschlagslauf:

```sh
node dev/tools/input-profile.mjs normalized-replay.json
```

Eingabeformat: `format:"aigcf-input-observations/1"`, Spielkennung `game`, feste Taktrate `rate`, Herkunft `source:"human"|"ai"|"mixed"`, `inputStage:"requested"` und mindestens 60 lückenlose `samples` ab Tick 0. Beispiel eines Samples: `{ "tick":0, "mouse":[2,0], "stick":[0.2,0], "wheel":0, "buttons":[{"key":"Space","phase":"down"}], "pulses":[] }`. Kanäle dürfen fehlen. Mauswerte sind relative Einheiten dieses Ticks, Stickwerte absolute Auslenkung. `buttons` enthält nur tatsächliche Übergänge, `pulses` ausdrücklich momentane Aktionen. Keine menschliche Herkunft aus einem Protokollmodus wie `human` ableiten.

Der Vorschlag enthält Quellhash, Stichprobenzahl und Methode `empirical-quantiles/1`: P99 für Beträge und Änderungen, P10 für Abstände. Tastenhalte- und Freigabezeiten werden pro Taste getrennt ausgewertet und erst ab je vier gemessenen Intervallen vorgeschlagen. Fehlende Kanäle ergeben `null`, keine erfundenen Standardwerte. Antwortzeit und Touchkalibrierung bleiben offen. Mindestens 60 Samples ist eine technische Eingangskontrolle, keine ausreichende statistische Abnahme.

Direkt im Oxyd-Projekt kann eine bestehende Challenge-Aufnahme umgesetzt werden:

```sh
node ai-challenge/input-profile.mjs replay.json ai 1
```

Das letzte Argument wählt den Versuch. Der Betreiber deklariert die Herkunft ausdrücklich; sie wird nicht vom Werkzeug bewiesen. Ausgewertet werden angeforderte Impulse, begrenzt auf die gespeicherte Versuchslänge. Momentane Tastenaktionen liefern Wiederholabstände, keine erfundenen Keyup-Zeiten. Das Vorschlagswerkzeug verifiziert die Aufnahme nicht: zuvor mit dem passenden Adapter prüfen. Native bereits angewandte Aufnahmen nicht ungeprüft als ungefilterte Absicht einspeisen.

Alle Ausgaben tragen `candidate-only`; kein Überschreiben des Standardprofils, keine automatische Anwendung, kein Upload. Rohdaten, abgeleitete Kandidaten und Modellvergleiche lokal halten. Menschliche, KI- und gemischte Daten getrennt untersuchen; bereits begrenzte Bewegung darf nur mit expliziter Kennzeichnung als Zielstil dienen. Normierung, Eingabeempfindlichkeit und Spielstand gehören zur Herkunft. Spitzen, längere Haltephasen, Gegenlenken und Grenzfälle gesondert prüfen; Quantile allein erlauben keine Aussage „natürlich“.

## Abnahme und offene Erweiterungen

Automatisierte Abnahme: 40/−40, diagonale Übersteuerung, kleine Wechsel, verschiedene Taktraten, Neutralisierung, Einzelaufruf/Stapelgleichheit, getrennte Sitze/Tasten, Keydown/Keyup, Radüberschuss, Touchkontakt und Bewegung, Presetwechsel, Replaygleichheit und Ablehnung abweichender Profile. Vergleichswerte und sichtbare Bewegung an unabhängigen Partien beurteilen. Keine Verbesserung durch bloßes Verstecken ungültiger Replayergebnisse.

Offen: Nutzerbewertung des Bewegungsbilds, kalibrierte Spielvorgaben für weitere Spiele, Touch-/Gestenaufnahmen, Druck/Neigung/Lenkrad/Pedale und Auswahl eines datenbasierten Standardpresets anhand unabhängiger Replays. Diese Kanäle sind Erweiterungsmöglichkeiten, keine behaupteten bestehenden Oxyd-Funktionen. Die ursprüngliche Gamepad-Ausnahme gilt nur für die analoge Glättung: digitale Übergänge können nach der späteren Nutzerpräzisierung trotzdem ein eigenes zeitliches Budget erhalten.
