# AIGCF: kommerzielle Nutzung und Lizenzstrategie

Stand: 16.12.2026. Entscheidungsgrundlage, kein bereits verfügbares Kaufangebot.
Die aktuelle [LICENSE](LICENSE) erlaubt private nichtkommerzielle lokale
Erprobung. Firmen-, Instituts-, Vertriebs- und Hostingrechte werden gesondert
vereinbart. Kostenlose offizielle Spiele bleiben davon getrennt.

## Nachbesserung nach der Prüfung vom 16.12.2026

Ergänzung: LICENSE 1.2 enthält nun einen ausdrücklichen TDM-/KI-Trainingsvorbehalt.
AI_POLICY.json liefert die projektbezogene maschinenlesbare Erklärung; TDM_POLICY.md
beschreibt die Ausnahmen, GitHub-Grenzen und die Schutzstrategie. Ein Generator
bereitet pfadbegrenzte TDMRep-Regeln für eigenes Hosting vor. Auf GitHub ist damit
kein originweiter TDMRep-Endpunkt aktiviert; ein eigener öffentlicher Server ist
weiterhin nicht konfiguriert. Private Agentenexperimente bleiben erlaubt.

Die technisch behebbaren Dokumentations- und Paketlücken wurden geschlossen:

- LICENSE 1.1 erläutert den nicht ausschließlichen Charakter und die Abgrenzung
  privater von betrieblicher/institutioneller Nutzung. Bestehende Erlaubnisse
  und zwingende gesetzliche Befugnisse werden nicht rückwirkend eingeschränkt.
- Python führt LICENSE, RIGHTS.md und eigene, auf den Client begrenzte
  THIRD_PARTY_NOTICES.md mit. Paketmetadaten verlangen alle drei Dokumente.
  Build und Check gleichen LICENSE und RIGHTS.md mit den Pflegequellen ab.
- Der Vendor-Parser erhält den vollständigen MIT-Text mit nachvollziehbarer
  Herleitung und unveränderten ursprünglichen Quellhinweisen. Das ist eine
  Ergänzung der bereits deklarierten MIT-Bedingungen, keine neue Relizenzierung.
- Die originale Lizenz von ws wird zusätzlich im npm-Paket mitgeführt.
- CONTRIBUTING.md legt die Prüfung von Herkunft und kommerzieller
  Lizenzierungsbefugnis vor Übernahme externer Beiträge fest. Es ersetzt keine
  noch abzuschließende Beitragsvereinbarung.
- Pakettests prüfen die mitgelieferten Texte; `dev/tests/python-package.py`
  kontrolliert zusätzlich tatsächliche Wheel- und Quellarchive samt Metadaten.

Weiter offen bleiben historische Rechteketten und Firmenrechte, individuell
passende Kunden-/Beitragsverträge sowie die Entscheidung über Veröffentlichungs-
plattform und einen dort wirksam ausgelieferten TDM-Vorbehalt. Diese Punkte
werden durch ergänzte Dateien nicht als erledigt bescheinigt.

## Ausgangsbefund der vertieften Prüfung vom 16.12.2026

Die bestehende Lizenz hält die wesentlichen kommerziellen Verwertungswege offen.
Sie ist aber weder ein vollständiger Kundenvertrag noch ein Nachweis, dass alle
Bestandteile ausschließlich dem Projektinhaber gehören. Eine pauschale Aussage
„alle nötigen Rechte sind gesichert“ wäre daher nicht belastbar.

Geprüft wurden LICENSE, python/LICENSE, RIGHTS.md, dieses Dokument,
THIRD_PARTY_NOTICES.md, Paketmetadaten, öffentliche Dateiliste, Migrations- und
Vendor-Nachweise sowie die lokal vorhandene Git-Historie. Ausgangscommit:
`da5f9afb69361063818bb9be402eeb397a71a123`. Der Arbeitsstand enthält zusätzlich
laufende Entwicklung bis Paketversion 0.14.0; das ist keine Aussage über einen
bereits veröffentlichten oder produktionsreifen Stand.

Historische Verträge, Arbeitgeber-/Auftraggebervereinbarungen, eine vollständige
Herkunftsprüfung jeder Codezeile und individuelle GitHub-Vertragsbedingungen
lagen nicht vor. Die folgenden Bewertungen sind eine technische und rechtliche
Vorprüfung, keine abschließende anwaltliche Freigabe.

### Priorität der Geschäftsmodelle

1. **Bezahlte Integration mit begrenzter Evaluierung:** zuerst einen Pilotkunden
   mit eigener Spielumgebung gewinnen. Lieferumfang: ein Adapter, dokumentierte
   Beobachtungen und Aktionen, reproduzierbarer Prüflauf und Ergebnisbericht.
   Berechnung nach vereinbarten Meilensteinen oder Aufwand mit Obergrenze.
   Abnahme anhand technischer Kriterien, kein Versprechen einer bestimmten
   Agentenleistung. Der Pilotvertrag muss die institutionelle Nutzung ausdrücklich
   erlauben; die kostenlose Privatlizenz deckt sie nicht automatisch ab.
2. **Jährliche Organisationslizenz für Eigenbetrieb plus Wartung:** nach einem
   erfolgreichen Pilot. Lizenz nach benannter Organisation/Team und erlaubtem
   Einsatzumfang, statt schwer überprüfbarer einzelner Trainingsschritte.
   Konzernunternehmen, Auftragnehmer, Test-/Produktivbetrieb und Updates konkret
   abgrenzen. Laufzeitlizenz und dauerhafte Versionslizenz mit optionaler Wartung
   sind unterschiedliche Angebote und müssen entsprechend formuliert werden.
3. **OEM-/SDK-Vertriebslizenz:** für Studios oder Werkzeuganbieter, die den Kern
   mit ihrem Produkt ausliefern. Grundentgelt je Produkt, gegebenenfalls zusätzliche
   vereinbarte Stück-/Umsatzstaffel. Nur die benannten Komponenten und notwendigen
   Endnutzerrechte freigeben; Assets und Marken separat behandeln. Erst anbieten,
   wenn Paketgrenzen und Rechtekette belastbar sind.
4. **Betreute Evaluation, später Hosting/API:** zunächst als klar begrenzte
   Dienstleistung; danach gegebenenfalls Grundpreis mit Rechenkontingent und
   Mehrverbrauch. Der aktuelle lokale Transport ist kein fertiger mandantenfähiger
   Cloud-Dienst. Isolation, Authentifizierung, Quoten, Betrieb, Datenschutz und
   Umgang mit fremdem Agentencode müssen vor einem solchen Angebot stehen.
5. **Eigene Aufgabenpakete, Modelle oder Datensätze:** nur als spätere Ergänzung
   mit eigener Herkunftsprüfung und Lizenz. Nutzbarkeit durch AIGCF ist kein
   Beleg für vermarktbare Rechte. Keine Kundeneinreichungen oder fremden Replays
   automatisch in Verkaufs- oder Trainingsbestände übernehmen.

Empfehlung: Integration und Organisationslizenz als ersten Geschäftsweg prüfen.
Öffentlich sichtbare, eingeschränkt nutzbare Quellen können der Evaluierung dienen;
sie müssen dafür nicht unter eine freie Lizenz gestellt werden. Ein Wechsel zu
Open Core oder einer permissiven Gesamtlizenz ist für diese Modelle nicht nötig.
Nachfrage, Zahlungsbereitschaft und tragfähige Preise sind noch nicht belegt.
Vor einem Tarif Rechenkosten, Entwicklungsaufwand, Support und laufende Pflege
mit einem realen Pilotprojekt messen. Sponsoring kann ergänzen, ersetzt aber
keine Nutzungsvereinbarung für kommerzielle Kunden.

### Was die aktuelle LICENSE bereits abdeckt

| Gegenstand | Befund | Konsequenz |
| --- | --- | --- |
| Kostenlose Erprobung | Abschnitt 2: privat, nichtkommerziell, lokal; Anpassung und Adapterexperimente erlaubt | Kein allgemeines kostenloses Unternehmensrecht |
| Kommerzielle Verwendung | Abschnitte 2, 3 und 6: nicht allgemein eingeräumt, gesonderte Vereinbarung | Bezahlte Eigenbetriebs- und Integrationslizenzen bleiben möglich |
| Weitervertrieb, Einbettung, Unterlizenzierung | Abschnitt 3 behält diese Nutzungen vor | OEM-/SDK-Lizenzen können gesondert verkauft werden |
| Hosting für andere | Abschnitt 2 schließt eine allgemeine Hosting-Erlaubnis aus | Eigenes Hosting oder eine Partnerlizenz bleibt möglich |
| Zukünftige kostenpflichtige Angebote | Abschnitt 6 ausdrücklich vorgesehen | Kein automatisches Recht auf künftige Versionen, Hosting oder Support |
| Spielinhalte und Modelle | Abschnitt 2 gewährt daran nicht automatisch Rechte | Framework-, Asset-, Daten- und Modelllizenzen getrennt halten |
| Fremdrechte und frühere Erlaubnisse | Abschnitt 4 nimmt sie ausdrücklich aus | Kein rückwirkender Entzug und keine Umwidmung von Drittcode |
| Ideen und Schnittstellenprinzipien | Abschnitt 4 beansprucht daran kein ausschließliches Urheberrecht | Ein unabhängiger Nachbau lässt sich nicht allein mit dieser Lizenz ausschließen |

Rechtsgrundlagen für abgegrenzte Nutzungsrechte und Softwareverwertung:
[§ 31 UrhG](https://www.gesetze-im-internet.de/urhg/__31.html),
[§ 69c UrhG](https://www.gesetze-im-internet.de/urhg/__69c.html).
Die Grenze bei Ideen und Grundsätzen folgt aus
[§ 69a UrhG](https://www.gesetze-im-internet.de/urhg/__69a.html).
Zwingende Nutzungsbefugnisse bleiben bestehen; insbesondere sind institutionelle
Lehrnutzungen nicht pauschal durch eine Vertragsformulierung ausschließbar:
[§ 69d UrhG](https://www.gesetze-im-internet.de/urhg/__69d.html),
[§ 69g UrhG](https://www.gesetze-im-internet.de/urhg/__69g.html).

### Konkrete Lücken und Maßnahmen

**Rechtekette und externe Beiträge — vor kommerzieller Zusicherung klären.**
`dev/migration-source.json` belegt Herkunft und Dateihashes, nicht die Berechtigung
zur kommerziellen Lizenzierung. Die lokale Git-Historie weist einen Autorennamen
aus; auch das ersetzt keine Prüfung von Firmen-, Arbeitnehmer-, Auftrags- oder
Drittrechten. Vendor-Dateien nennen Dongleware Verlags GmbH und Dosing GmbH.
Diese Hinweise erhalten, keine persönliche Alleininhaberschaft unterstellen.
Eine Rechteübersicht je auszuliefernder Komponente mit Quelle, Inhaber, Lizenz,
früheren Veröffentlichungen und Vertragsnachweis anlegen. Für externe Beiträge
vor Übernahme eine dokumentierte, ausreichende kommerzielle Lizenzierungs- und
Unterlizenzierungsbefugnis vereinbaren. DCO/Autorennennung allein reichen dafür
nicht. Arbeitgeberrechte können insbesondere aus
[§ 69b UrhG](https://www.gesetze-im-internet.de/urhg/__69b.html) folgen.

**Abgrenzung privater und geschäftlicher Nutzung — präzisieren.**
Abschnitt 2 ist bereits eng, definiert aber „private, noncommercial“ nicht näher.
Für eine künftige Fassung ausdrücklich erläutern, dass Arbeit im Auftrag oder
zugunsten einer Firma/Organisation, bezahlte Aufträge und betriebliche Forschung
nicht durch die kostenlose Privat-Erlaubnis abgedeckt sind, auch ohne direkten
Verkauf des Frameworks. Gesetzlich erlaubte Nutzungen ausnehmen. Das ist eine
Klarstellungsempfehlung, keine rückwirkend eingeführte Vertragsbedingung.

**Training und spätere Ergebnisverwertung — gesondert regeln.**
Privates lokales Agententraining ist ausdrücklich erlaubt. Daraus entsteht kein
automatisches Eigentum des Frameworkanbieters an selbst erstellten Adaptern,
Modellen oder Ergebnissen anderer Nutzer. Ebenso wenig erteilt die Lizenz Rechte
an fremden Trainingsdaten. Die spätere Verwertung eines rechtmäßig privat
erzeugten, eigenständigen Modells ist nicht mit der kommerziellen Nutzung von
AIGCF gleichzusetzen. Eine Beteiligung an jeder späteren Modellverwertung lässt
sich aus dem jetzigen Text nicht verlässlich ableiten. Wenn dies ein Geschäftsmodell
werden soll, Ergebnisnutzung und Vergütung vor dem Training ausdrücklich und
rechtlich wirksam vereinbaren. Für übliche Kundenprojekte ist eine Vergütung für
Software, Integration und Betrieb klarer als ein pauschaler Anspruch auf Ergebnisse.

**Text und Data Mining des veröffentlichten Materials — nicht mit Agententraining
in einer Spielumgebung verwechseln.** Die Texte enthalten keinen ausdrücklich
ausgearbeiteten TDM-Vorbehalt. Für online zugängliche Werke verlangt § 44b Absatz 3
einen maschinenlesbaren Vorbehalt. Einen bloßen „All rights reserved“-Hinweis nicht
als gesicherte technische Umsetzung behandeln. Vor einer Umsetzung Umfang,
ausdrücklich erlaubte Privatnutzung, Drittcode und tatsächliche Auslieferungswege
abgrenzen. TDMRep ist eine mögliche technische Signalisierung, keine Garantie der
Wirksamkeit und kein W3C Recommendation Standard. Eine beliebige JSON-Datei im
Repository erfüllt nicht automatisch die Anforderungen am jeweiligen Origin.
Zwingende Schranken bleiben bestehen; § 60d ist nach § 69d Absatz 6 nicht auf
Computerprogramme anzuwenden, andere Werkarten sind getrennt zu beurteilen.
Siehe [§ 44b im UrhG](https://www.gesetze-im-internet.de/urhg/BJNR012730965.html#BJNR012730965BJNE004802360),
[§ 69d](https://www.gesetze-im-internet.de/urhg/__69d.html) und
[TDMRep Community Group](https://www.w3.org/community/tdmrep/).

**GitHub-Plattformrechte — eigene Lizenz ist kein vollständiger Ausschluss.**
Die am Prüftag abrufbaren GitHub Terms, wirksam seit 27.04.2026, gestatten in D.4
GitHub und verbundenen Unternehmen auch KI-Training mit Inhalten. D.5 erlaubt
plattformbezogene Nutzung und Forks; D.6 ersetzt keine separat vereinbarte
kommerzielle Relizenzierungsbefugnis für Beiträge. Das Opt-out in J.3 für Inputs
und Outputs nimmt die Rechte aus D.4–D.8 ausdrücklich nicht zurück. Für private
Repositories enthält E.3 gesonderte Grenzen. Die konkrete Kontovertragslage wurde
nicht geprüft. Besonders wertvolle neue Aufgabenbestände und Modelle bis zur
Entscheidung über Hosting/Vertrag vertraulich halten; bereits veröffentlichte
Kopien werden durch spätere Lizenzänderung oder Privatschaltung nicht zurückgeholt.
Quelle: [GitHub Terms of Service, D/E/J](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service).

**Paket- und Fremdlizenzbefunde.**

- Root-Lizenz und `python/LICENSE` sind bytegleich; npm deklariert
  `SEE LICENSE IN LICENSE`, Python verweist auf seine LICENSE-Datei.
- Die npm-Paketprüfung (`node --test dev/tests/package.test.mjs`) besteht mit
  zwei Tests, einschließlich `npm pack --dry-run --json --ignore-scripts`.
  LICENSE, RIGHTS.md und THIRD_PARTY_NOTICES.md sind im npm-Paket vorgesehen.
- Im eigenständigen `python/`-Projekt fehlen RIGHTS.md und THIRD_PARTY_NOTICES.md,
  auf die die Lizenz verweist. Vor Python-Vertrieb Begleittexte mitführen und
  deren Aufnahme in Wheel und Quelldistribution prüfen. Ein Wheel wurde in dieser
  Vorprüfung nicht gebaut.
- Einzige direkte npm-Laufzeitabhängigkeit ist `ws@8.18.3`, mit vorhandenem
  MIT-Lizenztext. Die Lockdatei nennt 124 MIT-, 16 ISC-, 4 Apache-2.0-, eine
  BlueOak-1.0.0- und eine BSD-3-Clause-Abhängigkeit, überwiegend Entwicklungswerkzeuge.
  Darin wurde kein Copyleft-Lizenzkennzeichen gefunden. Metadaten sind keine
  vollständige Prüfung aller enthaltenen Dateien oder optionalen Binärbestandteile.
- Bei der vendorten Parserkopie `i18xe-sync@1.6.0` bestehen Copyright-/MIT-Kurzhinweise,
  aber kein vollständiger MIT-Lizenztext im Vendor-Verzeichnis. Die npm-Metadaten
  erklären MIT; auch das geprüfte Upstream-Tarball enthält keine gesonderte
  LICENSE-Datei. Vollständigen, zur Herkunft passenden Lizenznachweis beschaffen
  und mitführen. `provenance.json` allein ersetzt ihn nicht. Das betrifft den
  öffentlichen Entwicklungs-Export; der Parser ist nicht Teil des npm-Laufzeitpakets.
- Der laufende Trainingspilot führt zusätzlich NumPy in
  `dev/tools/requirements-learning.txt`. Python-Trainingsumgebung und etwaige
  mitgelieferte Binärbibliotheken vor deren Distribution separat inventarisieren;
  sie werden durch die npm-Lockdateiprüfung nicht abgedeckt.

### Anforderungen an den ersten Kundenvertrag

Vertragspartner, Komponenten und Versionen, nicht ausschließlicher Nutzungsumfang,
Organisation/Konzern, erlaubte Nutzer und Betriebsarten, Gebiet und Laufzeit,
Entgelt und Abrechnung, Updates und Support, Abnahme, Haftung/Gewährleistung,
Kündigung und Folgen für rechtmäßig ausgelieferte Kopien konkret vereinbaren.
Bei dauerhafter Softwareüberlassung die Erschöpfung des Verbreitungsrechts nach
§ 69c Nummer 3 prüfen; kein pauschal uneingeschränkt wirksames Weiterverkaufsverbot
versprechen. Lizenzbedingungen vor Erwerb zugänglich machen und Zustimmung sowie
genaue Vertragsfassung dokumentieren; ein README-Link ist kein vollständiger
Vertragsabschlussprozess.

Eigene vorbestehende Komponenten und allgemein wiederverwendbare Verbesserungen
vertraglich von kundenspezifischen Ergebnissen abgrenzen. Dem Kunden nur die
benötigten Rechte gewähren; keine ungewollte ausschließliche Übertragung des
Frameworks über Einkaufsbedingungen akzeptieren. Kundendaten, vertrauliche
Aufgaben, Replays und Modelle nur für vereinbarte Zwecke verarbeiten; Training
für eigene Zwecke erfordert eine passende eigene Berechtigung. Bei Hosting
gegebenenfalls Auftragsverarbeitung, Unterauftragnehmer, Löschung und Export
regeln. Vor dem ersten verbindlichen Lizenzangebot fachanwaltlich prüfen lassen.

Die ursprüngliche Vorprüfung änderte LICENSE und python/LICENSE nicht. Die oben
dokumentierte Nachbesserung ergänzt anschließend Version 1.1. Offene Nachweise
und künftige Vertragsbedingungen werden nicht durch pauschal strengere
Eigentumsbehauptungen ersetzt.

## Geeignete Erlösmodelle

| Modell | Bezahlte Leistung | Vorher zu klären |
| --- | --- | --- |
| Integration und Support | Adapterentwicklung, Einführung, Wartung mit begrenztem Leistungsumfang | Aufwand, Rechte am Auftragscode, Abnahme, Supportzeit |
| Kommerzielle Eigeninstallation | Nutzung des Frameworks in benannten Produkten oder innerhalb einer Organisation | Nutzer/Installationen, Laufzeit, Updates, Weitergabe und Konzernnutzung |
| Betreute Evaluierung | Ausführung, überprüfbare Berichte, vertrauliche Aufgaben und betreute Infrastruktur | Rechenkosten, Datennutzung, Vertraulichkeit, Löschung und Ergebnisrechte |
| OEM-/SDK-Lizenz | Einbettung klar abgegrenzter Komponenten in fremde Produkte | erlaubte Komponenten, Distribution, Unterlizenzierung und Fremdlizenzen |

Als erste zu prüfende Option bietet sich ein begrenzter Integrationsauftrag an:
Er kann Bedarf und tatsächlichen Aufwand zeigen, bevor ein dauerhaft betriebener
Dienst aufgebaut wird. Wiederkehrende Lizenzen und Hosting erst nach belastbaren
Pilotdaten kalkulieren. Keine Nachfrage, Preise oder Einnahmen werden hier als
bereits nachgewiesen behauptet. Wettbewerbsresultate und Informationsvorteile
sind keine verkaufte Leistung; bezahlte Aufträge von öffentlichen Wertungen trennen.

## Lizenzrechtliche Voraussetzungen

1. Rechtekette je Komponente dokumentieren: ursprünglicher Autor, Migration,
   frühere Lizenz, Auftraggeber-/Arbeitgeberrechte, Drittcode und Nachweise.
   Die jetzige Sichtprüfung ersetzt keine Prüfung historischer Verträge.
2. Beiträge nur mit dokumentierter Berechtigung und einer ausdrücklich
   vereinbarten Erlaubnis zur vorgesehenen kommerziellen Lizenzierung übernehmen.
   Ein Pull Request oder DCO allein ersetzt keine passend vereinbarte
   Relizenzierungsbefugnis. Keine stillschweigende Rechteübertragung behaupten.
3. Eigene Software, historische Spielinhalte, Marken, Aufgaben, Kundendaten,
   Replays und Modelle getrennt behandeln. Die Frameworklizenz gibt keine
   Bolo-, Oxyd- oder Spacola-Assets zur Weiterverwendung frei.
4. Geschäftsvertrag nach Angebot festlegen: Umfang, Versionen, Gebiet, Laufzeit,
   Entgelt, Updates, Support, Gewährleistung/Haftung, Kündigung, Rechte an
   Anpassungen und Umgang mit bereits rechtmäßig ausgelieferten Kopien.
5. Für Hosting und Evaluierung gesondert Datenverarbeitung, Vertraulichkeit,
   Aufbewahrung, Löschung und Rechte an Ergebnissen regeln. Kein automatisches
   Recht beanspruchen, fremde Einreichungen oder Kundendaten zum Training zu nutzen.
6. Vor kommerziellem Vertrieb Lizenzvereinbarkeit und vollständige Notices im
   tatsächlich ausgelieferten Paket prüfen. Open-Source-Fremdcode bleibt unter
   seiner Lizenz; eine proprietäre Root-Lizenz ersetzt diese nicht.

Eine spätere offene Lizenz für klar abgegrenzte Komponenten bleibt eine bewusste
Option. Bereits wirksam gewährte offene Rechte lassen sich nicht durch bloßen
Austausch dieser Datei rückwirkend beseitigen. Für den jetzigen Schutzwunsch
werden deshalb keine pauschalen MIT-, Apache- oder Creative-Commons-Rechte am
Gesamtprojekt oder an Spielassets eingeräumt.

## Konkrete nächste Entscheidungen

- Ein abgegrenztes Pilotangebot mit Aufwand, Abnahme und Supportgrenze definieren.
- Rechte an migriertem Code und externe Beiträge zuerst prüfen; ungeklärte
  Komponenten nicht in ein kommerzielles Lizenzversprechen einschließen.
- Herkunft und fortgesetzte Nutzung der Spielnamen mit datierten Originalen,
  Vertriebsunterlagen, Webseitenständen und Veröffentlichungen sichern.
- Individuelle Lizenzbedingungen und Kennzeichenlage vor einem verbindlichen
  Kundenangebot fachanwaltlich prüfen lassen. Kein flächendeckender Rechte-Audit
  und keine EU-weite Markenfreigabe sind mit diesem Nachtrag bescheinigt.

Rechtsgrundlagen: [§ 31 UrhG](https://www.gesetze-im-internet.de/urhg/__31.html),
[§ 69a UrhG](https://www.gesetze-im-internet.de/urhg/__69a.html),
[§ 69b UrhG](https://www.gesetze-im-internet.de/urhg/__69b.html).
