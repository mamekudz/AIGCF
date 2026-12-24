# Snapshot/Restore: Codebefund und offener Vertragsentwurf

Stand 22.12.2026, lokaler AIGCF-Code 0.35.1, HEAD 5f65158. Bestehende redaktionelle Arbeitskopie-Aenderungen erhalten. Keine Laufzeitimplementierung oder Versionserhoehung in diesem Auftrag.

## Vorhanden

- src/core.mjs, Challenge.branch: predict oeffnet eine frische Sitzung, spielt bisherige reset-/step-Ereignisse nach und fuehrt alternative Eingaben aus. Kein Checkpoint, kein schneller Restore. verify oeffnet ebenfalls eine neue Sitzung und spielt das Replay nach.
- src/contract.mjs und src/index.mjs: keine oeffentlichen Snapshot-/Restore-Operationen. Der Basisvertrag hat zwoelf Operationen; auch die Erweiterungen unter src enthalten keinen entsprechenden Zustandsvertrag. reset beginnt einen neuen Versuch, keinen Ruecksprung auf einen beliebigen Takt.
- dev/pilots/bolo-learning/counterfactual.mjs: CloneGraph kopiert den eigenen JavaScript-Objektgraphen mit Prototypen, Deskriptoren, Zyklen und gemeinsamen Objektreferenzen. Probe verwendet isolierte Kopien fuer begrenzte Gegenproben. Kein allgemeiner Serializer fuer Closures, native Engineobjekte oder interne Slots etwa von Map/TypedArray. Funktionen werden als Referenzen weitergegeben. Nicht als oeffentlicher Paketexport vorhanden.
- PhysicsSnapshot in derselben Datei liefert ausgewaehlte Beobachtungsdaten (Ball, Schlaeger, Bewegungswerte, Hindernispositionen, Reserve, Score). Es enthaelt weder vollstaendigen Zufalls-/Objektzustand noch eine Restore-Implementierung.
- dev/pilots/bolo-learning/observation.mjs, CreateMonitor.Snapshot/Restore: echte Sicherung/Wiederherstellung des begrenzten Diagnosemonitor-Zustands. Ueber experimental/bolo-observation exportiert, aber kein Spielsnapshot.
- src/input-limits.mjs: AnalogAxis/DigitalButton bieten State und Reset, keine Restore-API. DigitalButton.State laesst beispielsweise den internen letzten tick aus. WheelInput und TouchContact haben weitere Zeit-/Kontaktzustaende. State-Ausgaben nicht ungeprueft als vollstaendige serialisierte Abbilder behandeln.
- Gate.snapshot betrifft Berechtigungs-/Aktivitaetsanzeige, keine Simulation.

## Festgelegt und vorgeschlagen

Nutzerentscheidung am 22.12.2026: scan und regions bleiben vorerst im Adapter. Kein neuer AIGCF-Standardbefehl in diesem Auftrag.

Vorschlag, noch nicht implementiert oder als API beschlossen: optionaler gemeinsamer Vertrag fuer Snapshot/Restore, mit spielfachspezifischer Serialisierung im Adapter. Zunaechst rein interne Checkpoints im isolierten Adapter-/Trainingsbetrieb. Keine direkte Ruecksetzung einer laufenden Challenge hinter deren Ruecken und keine ungepruefte Nutzung fuer Ranglisten.

Anforderungen an einen spaeteren Vertrag: feste Taktgrenze; Format-, Spiel-, Adapter-/Engine- und Eingabeprofilidentitaet; Zustand aller Spielobjekte, Spielzufallsstroeme, Timer, Warteschlangen, Eingabefilter und verbleibender Eingaben. Snapshotdaten tief isolieren. Beim Laden Identitaet, Grenzen und vollstaendigen Zustand vor der Mutation validieren. Fehler muessen die bisherige Sitzung unveraendert lassen.

Frameworkseitig fehlen Synchronisierung mit Replay-Praefix, Run.state, Versuchen, Budgets, Ereignissen, Echtzeituhr und Herkunft eines Trainingszweigs. Sicherheits-/Nutzungsbudgets duerfen durch Restore nicht zurueckgesetzt werden. Rechte bleiben beim bestehenden Gate. Checkpoints beschleunigen lokal, ersetzen aber nicht die unabhaengige Replay-Verifikation vom Anfang. Keine neuen Replay-Felder behauptet.

Abnahmekriterium fuer spaetere Implementierung: nach Snapshot bei T dieselben Folgeeingaben erneut ausfuehren; Zustand und Digest muessen an jedem verglichenen Folgetakt uebereinstimmen. Auch Timer, Zufall, gehaltene Tasten, begrenzte Analogbewegung und ausstehende Aktionen abdecken. Inkompatible/beschaedigte Abbilder ablehnen, Quelle bei Gegenproben unveraendert lassen. Erst danach Laufzeitvorteil messen.

## Tatsaechliche Pruefung

- node --test dev/tests/challenge.test.mjs: 44 Tests, 43 bestanden, ein Skip (Bolo-Prozessreferenz mangels AIGCF_BOLO_ROOT), null Fehler. Enthalten sind importierte Profil-/Prozesspruefungen.
- node --test --test-name-pattern='clone|monitor|graph' dev/tests/bolo-learning.test.mjs: zwei Tests bestanden.
- Direkter Modulcheck: Basisregister ohne snapshot/restore/scan/regions; Monitor Snapshot/Restore reproduziert die folgende Diagnose; AnalogAxis/DigitalButton ohne Restore-Methode.
- Keine neue vollstaendige Spielzustands-, Browser-, C#-, Bolo- oder Snapshot-Leistungsabnahme. Keine Implementierung, kein Commit/Push und keine Veroeffentlichung.
