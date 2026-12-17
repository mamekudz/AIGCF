# Entscheidungen

Rekonstruierte Entscheidungen tragen das belegbare Tagesdatum; keine erfundenen Entscheidungszeitpunkte. Quelle für ältere Einträge: Entwickleraufträge dieses Chats, die verlinkten Fachquellen und Git-Stand bis `0c95a48`. Unbekannte Alternativen werden nicht nachträglich als untersucht ausgegeben.

## D01 – Gemeinsamer Kern, Adapter bei den Spielen (16.12.2026, beschlossen/umgesetzt)

Ausgangslage: Oxyd enthält wiederverwendbare Challenge-Funktionen und Spielbesonderheiten. Entscheidung: Funktionen schrittweise nach AIGCF extrahieren, kompatible Schnittstellen und Hostadapter erhalten. Grund: andere Spiele anbinden, ohne bestehende Spiele zu brechen. Alternative vollständige Übernahme der Spielarchitektur verworfen: sie würde unnötige historische Abhängigkeiten verallgemeinern. Konsequenz: unabhängige Adaptertests und Referenzprüfungen; vollständiger Oxyd-Host bleibt außerhalb des Kerns. Siehe [Architektur](ARCHITECTURE.md).

## D02 – Paket statt Unterrepository (16.12.2026, beschlossen/umgesetzt)

Ausgangslage: Unklarheit über Logos und kopierte Dateien in Bolo. Entscheidung: lokale npm-Paketabhängigkeit, reproduzierbare Browserartefakte und portabler Server-Snapshot. Alternativen Submodul und handgepflegte Kopien nicht gewählt: die Paketgrenze passt zur gemeinsam genutzten Laufzeit und vermeidet divergierende Quellen. Folge: lokale Nachbarcheckouts sind Entwicklungskomfort, kein portabler Release. Logos bleiben in AIGCF. [Integrationsvertrag](../../dev/docs/integration.de-DE.src.md).

## D03 – Bolo-Pilot vor allgemeiner Engineplattform (16.12.2026, beschlossen)

Ausgangslage: langfristig Unity, native Systeme und unterschiedliche KI-Laufzeiten gewünscht. Entscheidung: Kern am Bolo-Piloten erproben, Fähigkeiten und Schemas versionieren, Unity zunächst nur als Architekturgegenprobe. Vollständigen Unity-Adapter und übermäßige Vorab-Abstraktion zurückgestellt. Grund: konkrete Integrationsfehler liefern belastbarere Erweiterungspunkte. Folge: bestehende Vertragsgrenzen offen ausweisen.

## D04 – Offline-Lernen mit verifizierten Beispielen (16.12.2026, umgesetzt als Experiment)

Ausgangslage: Regelbot bleibt hängen und verliert Bälle; Entwickler priorisiert lernfähiges Modell. Entscheidung: Nachahmungslernen, Fehlerfenster und isolierte Gegenproben, getrennte Ganzpartie-Splits; CPU-Inferenz. Reines Kopieren des Lehrers erwies sich als unzureichend, Gegenproben verbessern Ziele nur innerhalb ihres Horizonts. WebGL/WebGPU und Online-/Reinforcement-Lernen zurückgestellt, nicht grundsätzlich verworfen. Folge: kein Qualitätsversprechen allein aufgrund sinkenden Aktionsfehlers. [Versuche und Zahlen](../../dev/docs/bolo-learning.de-DE.src.md).

## D05 – Native Messaging zusätzlich zur Browser-KI (16.12.2026, umgesetzt als Beta)

Ausgangslage: lokaler Dienst soll aus öffentlichen Spielseiten bedienbar sein. Entscheidung: Erweiterung mit expliziter Tabfreigabe und fest registriertem Host; Browser-KI erhalten. Allgemeine ungeschützte lokale HTTP-Schnittstelle nicht eingesetzt. Grund: kontrollierter Verbindungspfad ohne offenen Port. Folge: separate Dienstinstallation, Store-/Entwickler-ID und native Registrierung müssen zusammenpassen. [Native-Beta](../../dev/docs/bolo-native.de-DE.src.md).

## D06 – Separate Erweiterungsversion (16.12.2026, umgesetzt)

Ausgangslage: Dienst und Erweiterung ändern sich unabhängig. Entscheidung: eigenes RELEASES.json für Chrome; Framework/Dienst und Protokoll separat versionieren. Gleichschaltung aller Versionsnummern verworfen. Konsequenz: Beta-Artefakte müssen beide Produktversionen ausweisen; GitHub-Release ist keine Store-Freigabe.

## D07 – Private Konzepte getrennt teilen (16.12.2026, umgesetzt)

Ausgangslage: Zusammenarbeit an internen Konzepten trotz öffentlichem Repository. Entscheidung: getrenntes privates Repository mit expliziter Dateifreigabe und eigenen Gulptasks. Ein vermeintlich privater Unterordner im öffentlichen Git bietet keinen Schutz. Konsequenz: private Inhalte nicht in öffentlichen Export aufnehmen; Zugang gesondert verwalten. [Privatablauf](../../dev/docs/private-concepts.de-DE.src.md).

## D08 – Repository als anbieterunabhängiges Gedächtnis (17.12.2026, umgesetzt)

Ausgangslage: lange Chats und Werkzeugwechsel verlieren Kontext; Statusabsätze widersprechen späteren Erweiterungen. Entscheidung laut Entwicklerauftrag: AGENTS.md als Regelquelle, docs/ai als navigierbares Gedächtnis, dünne CLAUDE-/GEMINI-Verweise. Alternativen vollständige Regelkopien je Anbieter und alleinige Chat-Memory verworfen: Drift und Anbieterabhängigkeit. Bestehende Fachquellen bleiben maßgeblich. Operative Wissensdateien werden direkt deutsch gepflegt, ohne doppelte Übersetzungsquellen. Folge: Pflege ist Definition of Done; reine Dokumentationskonsolidierung erhöht keine unveränderte Laufzeit-/Erweiterungsversion.

## Neue Entscheidungen

ID, Datum, Status, Ausgangslage, Entscheidung, Begründung, tatsächlich geprüfte Alternativen, verworfene Ansätze, Folgen und Belege ergänzen. Umfangreiche ADRs bei Bedarf separat ablegen; noch kein zusätzlicher ADR-Ordner erforderlich.
