# Gemeinsame Spielprofile und Fähigkeiten

Stand 17.12.2026, Entwicklungsstand 0.23.0, lokal implementiert. Grundlage für Unity-/Unreal-Adapter; erste Unity-C#-Bindung ab 0.24.0 in der [separaten Fachquelle](unity.de-DE.src.md), Unreal weiterhin geplant. Pflegequelle für Code: `src/game-profile.mjs`; unabhängige Referenz: `examples/grid.mjs`. Alte Challenge-Verträge und Replays 0.2.0 bleiben unverändert. Vektorprofile sind eine ausdrücklich separate Erweiterung `aigcf-game/1`; sie werden nicht als gültige alte Raster-/PNG-Sitzungen ausgegeben.

## Gemeinsame Definition

`ValidateGameProfile`, `ValidateProfileData`, `ValidateEpisode` und `NegotiateProfile` sind ohne Node-/Browserimporte nutzbar. Sie verwenden den bestehenden gemeinsamen Schemaprüfer; kein engineabhängiger Validator. `npm run build` erzeugt unter `schemas/` reproduzierbar die JSON-Hüllen für Spielprofile, Fähigkeiten und Anforderungen sowie das konkrete Rasterprofil und seinen Konformitätsvektor. `check` erkennt Abweichungen. Die JSON-Hüllen prüfen Struktur; die zusätzlichen semantischen Regeln unten bleiben für C#/C++-Implementierungen verbindlich. Generierte Dateien nicht von Hand bearbeiten.

Ein Profil enthält `contract`, `id`, `version`, `seed`, `capabilities`, `observation`, `action` und `result`. ID und positive Profilversion binden die Datenbedeutung; Änderungen von Einheiten, Achsen, Aktionen oder Ergebnissemantik erfordern eine neue Profilversion. Transport-, Paket- und Replayversion sind getrennt. IDs verwenden Kleinbuchstaben, Ziffern, Punkt, Unterstrich und Bindestrich, maximal 64 Zeichen.

Datenschemas verwenden einen geschlossenen, begrenzten Teil von JSON Schema: object (properties, required, additionalProperties=false), array (items und explizite minItems/maxItems), integer/number (endliche minimum/maximum), boolean oder string mit endlicher enum. `x-unit` beschreibt die Einheit; Vektoren sind begrenzte Arrays mit gemeinsamer Einheit und festgelegter Achsenreihenfolge. Tiefe höchstens acht, höchstens 64 Felder je Objekt, höchstens 4096 Elemente je Array. Unbekannte oder beim jeweiligen Typ unpassende Schlüsselwörter werden abgelehnt, nicht ignoriert. Keine DOM-/Engineobjekte, keine unbegrenzten Freitext- oder Binärdaten. Andere Datenformen benötigen eine geprüfte Vertragserweiterung.

## Fähigkeiten und Aushandlung

| Feld | Bedeutung |
| --- | --- |
| modes | unabhängige Angebote steps und/oder live |
| timeAuthorities | genau ein Eintrag pro angebotenem Modus: steps=host, live=engine |
| reset, headless | explizite boolesche Fähigkeiten; nicht aus dem Engineprodukt ableiten |
| players | deklarierte Anzahl 1–64; keine automatische Teilnehmerfreigabe |
| replay | exact, tolerant oder record-only; Aushandlung verlangt exakte Übereinstimmung |
| reproducibility | none, environment oder cross-platform; exact mit none ist unzulässig |

Diese Angaben sind Fähigkeitenbehauptungen des Adapters, kein automatischer Nachweis. Die Rasterreferenz belegt environment/exact. Plattformübergreifende Physik, tolerant-Replayprüfer und allgemeiner Aufzeichnungsdienst sind damit nicht implementiert.

Anforderungen nennen dieselbe Vertragsversion, priorisierte Profil-IDs mit unterstützten Versionen, einen Modus, Pflichtfähigkeiten reset/headless und Replayart. Die erste passende Profil-ID und deren höchste gemeinsam unterstützte Version gewinnen. Fehlende Pflichtfähigkeit, falscher Vertrag oder inkompatibles Profil scheitern vor Prozessstart. Das Ergebnis enthält eine Kopie des Profils und genau eine Zeitautorität. Aushandlung erzeugt weder eine Uhr noch eine neue Spielsitzungsverwaltung.

`seed=none` verbietet einen Seed einschließlich Null. `optional` erlaubt Weglassen oder einen Integer 0–4294967295. `required` verlangt ihn. Kein Dummy-Seed. Episodenoptionen sind geschlossen und enthalten derzeit nur den optionalen Seed. Das Spiel muss einen angenommenen Seed selbst anwenden; das Schema erzeugt keinen Zufall.

## Referenz für Unity und Unreal

`grid-navigation/1`: 5×5 Zellen, Position/Target als zweidimensionale Vektoren in der Reihenfolge x,y; y wächst nach unten. Start (0,0), Ziel (4,4), bounds (5,5). Aktionen stay/right/left/up/down, Randaktion bleibt am Rand. Eine angewendete Aktion entspricht einem Schritt. Erfolg am Ziel, Ende nach 40 Schritten. Ergebnis success/steps. Kein Seed, keine Enginephysik, keine Pixelannahme.

`schemas/grid-conformance.json` enthält Startbeobachtung, acht bekannte Aktionen, Ergebnis und Randfall. Derselbe Python-Bot unter `dev/pilots/grid/bot.py` wird über ProcessAgent und die authentifizierte Browserkopplung geprüft: viermal right, viermal down, success=true/steps=8. Nachspielen derselben Aktionen reproduziert Position und Ergebnis. Das ist eine Referenzprüfung, kein neuer offizieller Replay-/Rankingdienst.

Geprüft sind außerdem falsche Version, fehlende Fähigkeit, ungültige Daten/Einheitenstruktur, Seedregeln, Reset und veraltete Episoden, getrennte Verbindungen, Ablauf und Abbruch. Das sichtbare Beispiel startet über `npm run example:grid-browser`; [Browserkopplung](browser-coupling.de-DE.src.md). Keine Unity- oder Unreal-Laufzeit für diese Abnahme benutzt.

## Integration und offene Abnahmen

Ein nativer Adapter muss Beobachtungen/Aktionen mit dem gewählten Profil prüfen, Eingaben nur im Enginekontext anwenden und die tatsächliche Ausführung bestätigen. ProcessAgent korreliert Antworten mit der angefragten Episode. Vor Reset/Abbruch ausstehende Aktionen widerrufen oder abwarten; niemals eine Antwort der alten Episode auf die neue Welt anwenden. Im Browser erledigt die Kopplung diese Bindung; der Client muss weiterhin die echte Spielwelt zurücksetzen. Agentenpause ist keine Spielpause.

Live-Modus verwendet ausschließlich die Engine-Uhr. Die Kopplung prüft monotone Ticks, aber kennt nicht den aktuellen Enginetick während einer asynchronen Anfrage. Vor Anwendung muss der Host zusätzlich Aktualität, Frist und Rechte prüfen. Die kontrollierte Rasteraufgabe ist kein Live-Latenznachweis. Ab 0.33.0 bieten `grid-navigation/1` sowie Unity-/Unreal-Abnahmen den Live-Modus lokal an; neutrales `stay` füllt Fristlücken. Wiederverbindung erfordert eine neue lokale Freigabe und startet eine neue Kopplung/Episode; kein implizites Fortsetzen.

Nächste Schritte nach der ersten Unity-Editorbindung: Player-/Web-Abnahmen und Unreal-Bindung der Rasterreferenz mit echten Engineversionen; Teilnehmer-/Ergebnisjournal und Replaygraderweiterungen; echte Windows/macOS/Linux-Matrix. Bestehende Framework-Sitzungen und Gate bleiben Eigentümer ihrer Rechte und alten Protokolle.
