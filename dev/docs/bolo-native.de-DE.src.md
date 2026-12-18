# Bolo: lokaler Native-Messaging-Prototyp

Aktueller Stand (17.12.2026): Framework/Dienst 0.17.1, Chrome-Erweiterung 0.2.4; Regelbot und Modell sind wählbar. Store-Einreichung erfolgt, Freigabe noch ausstehend. [Status und offene Probleme](../../docs/ai/KNOWN_ISSUES.md). Die nachfolgenden Entwicklungsabschnitte enthalten historische Stände. Für die eigenständige Installation den Abschnitt „Eigenständig installierbare Windows-Beta“ unten verwenden.

Der ursprüngliche Pilot nutzte die originale lokale Bolo-Engine und den Referenz-Regelbot. Die späteren Abschnitte dokumentieren Modellintegration und Veröffentlichung auf GitHub Pages.

## Aufbau

Spielseite → NativeWorker → Content Script → Erweiterungs-Service-Worker → Native-Messaging-Prozess (`node`) → Referenzbot. Antworten gehen denselben Weg zurück. Der Prozess ist der lokale KI-Dienst; er öffnet keinen Netzwerkport. Die Spielsimulation bleibt alleinige Zeitautorität.

Das bestehende Pilotprofil `bolo-tracking-observation/1` enthält Tick, Ballposition/-geschwindigkeit und Schlägerposition. Handshake `aigcf-bolo-native/1` handelt dieses Profil aus. Aktionsdaten entsprechen dem bisherigen Regelbot: vier Ticks, dx/dy als Ganzzahlen zwischen -16 und 16. BrowserAgent bindet Antworten an Anfrage und Generation und verwirft veraltete Aktionen. Keine neue allgemeine REST-/MCP-Operation.

## Entwicklungseinrichtung mit lokalem Checkout

1. Node.js ab 22 und lokale Bolo-Quellen bereitstellen.
2. In Chrome unter `chrome://extensions` Entwicklermodus aktivieren und `dev/pilots/bolo-native` als entpackte Erweiterung laden. Die angezeigte Erweiterungs-ID kopieren.
3. In PowerShell im AIGCF-Projekt:

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
npm run native:prepare -- <Erweiterungs-ID>
```

Das erzeugt ausschließlich `.local/bolo-native/host.cmd` und `host.json`. Keine automatische Registrierung. Danach den eigenen Host ausdrücklich registrieren; eine vorhandene Registrierung zuerst prüfen und nicht überschreiben:

```powershell
reg query HKCU\Software\Google\Chrome\NativeMessagingHosts\org.aigcf.bolo_pilot
reg add HKCU\Software\Google\Chrome\NativeMessagingHosts\org.aigcf.bolo_pilot /ve /t REG_SZ /d "$((Get-Location).Path)\.local\bolo-native\host.json"
npx gulp serve:bolo-pilot
```

4. Die ausgegebene Loopback-Adresse öffnen und die Erweiterung über ihre Symbolleisten-Schaltfläche für diesen Tab aktivieren. Nur `http://127.0.0.1:<Port>/` bzw. `/pilot/index.html` wird unterstützt. Keine automatische Seitenfreigabe.
5. Im Piloten die lokale Laufzeit auswählen, Beobachtungen ausdrücklich freigeben und den Bot starten. Pause und Abbruch geben die Steuerung zurück; die Partie läuft weiter. Canvas-Klick/ESC übernehmen manuell. Erneuter Start erzeugt einen neuen Hostprozess.

Entfernung: Erweiterung entfernen und ausschließlich die eigene Registrierung löschen:

```powershell
reg delete HKCU\Software\Google\Chrome\NativeMessagingHosts\org.aigcf.bolo_pilot /f
```

## Ausfälle und Grenzen

Pause, Abbruch, Tabwechsel, Seitenende und Freigabeentzug beenden die aktuelle Agentengeneration und Native-Verbindung. Hostabsturz wird durch Port-Trennung gemeldet. Fehlende Erweiterung oder ausbleibende Antworten führen nach dem bestehenden Anfrage-Timeout von einer Sekunde bei weiterlaufender Simulation zum Stopp. Kein automatischer Neustart oder Wechsel zu einem anderen Bot. Neustart benötigt eine Benutzeraktion.

Die Erweiterung verwendet `activeTab`, `scripting` und `nativeMessaging`, keine globale Hostfreigabe. Die aktiv freigegebene Seite ist Teil der Vertrauensgrenze: dies ist keine Isolation gegen bösartigen Code innerhalb dieser Seite. Der Host akzeptiert nur die konfigurierte Erweiterungs-Origin, maximal 16 KB je Frame und validierte Beobachtungen. Die Origin-Prüfung ist keine Absicherung gegen andere lokale Programme desselben Benutzers.

Native Installationspakete, Chrome-Web-Store-Verteilung, Linux/macOS-Installer, trainierte lokale Modelle und die Anbindung der öffentlichen Bolo-Seite sind weitere Schritte. Die bestehende Browser-KI bleibt unverändert verfügbar.

## Prüfungen

`npm run test:native` prüft echte Hostprozesse, fragmentierte Frames, Handshake, Referenzaktionen, EOF, ungültige Origin und übergroße Nachrichten. `npm run test:bolo-pilot` prüft den bestehenden Browserpfad mit Originalspiel und manueller Übernahme. Beide benötigen die lokalen Referenzpfade aus der Pilotdokumentation.

`npm run test:native-browser` ist eine ausdrückliche Windows-Integrationsprüfung mit installiertem Edge und Playwright aus `AIGCF_REFERENCE_ROOT`. Sie registriert vorübergehend den Host im Benutzerprofil, verweigert das Überschreiben einer vorhandenen Registrierung und entfernt ihre Registrierung im Abschlussblock. Ein eigenes Browserprofil und eine Testkopie der Erweiterung geben ausschließlich die Loopback-Seite automatisch frei. Diese Testfreigabe ist nicht Teil der ausgelieferten Erweiterung. Geprüft werden tatsächliches Native Messaging, Start, Pause, Neustart, Abbruch, manuelle Übernahme, Hostabsturz und Browser-Worker-Rückkehr. Die separate echte Chrome-Abnahme ist im folgenden Abschnitt dokumentiert.

API-Referenz: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging

## Echte Chrome-Abnahme am 16.12.2026

Ergänzt die obige automatisierte Prüfung: Chrome 143.0.7499.170 unter Windows, tatsächlich entpackt über `chrome://extensions` installiert. Die unveränderte Erweiterung wurde angepinnt und über ihre Symbolleisten-Schaltfläche für den lokalen Piloten freigegeben; keine automatische Content-Script-Testfreigabe.

- Native Laufzeit gestartet: echte Bot-Aktionen angewendet (erste Partie 218 Bot-Ticks, 56 Entscheidungen vor Pause).
- Pause zeigte manuelle Steuerung; direktes Fortsetzen und erneuter Start nach Partieende geprüft. Die Simulation läuft während einer Bot-Pause absichtlich weiter und kann enden.
- Abbruch gab manuelle Steuerung zurück und deaktivierte Pause/Abbruch.
- Ausschließlich der zu dieser Erweiterung gehörende native Node-Prozess wurde gezielt beendet. Chrome meldete `worker_failed`, stoppte den Bot und gab die Steuerung zurück. Anschließender Neustart erfolgreich.
- Neuladen der Spielseite trennte die Sitzung; keine Übernahme alter Eingaben und kein automatischer Neustart. Browser-Worker anschließend wieder mit tatsächlich angewendeten Aktionen geprüft.
- Öffentliche Bolo-Fassung in einem eigenen Chrome-Tab: Regelbot und trainiertes CPU-Modell gestartet, jeweils pausiert, danach manuell übernommen. Die AIGCF-Erweiterung wurde dort nicht aktiviert und die Spielquellen blieben unverändert.

Die Entwicklungs-Erweiterung und die benutzerspezifische Native-Host-Registrierung bleiben für weitere lokale Tests installiert. Zum Abschluss kein nativer KI-Prozess aktiv; der lokale Pilotserver bleibt erreichbar. Die lokale Erweiterungs-ID gehört ausschließlich in `.local/`.

## Vorgesehene Veröffentlichung

1. GitHub: Quellcode, Anleitung, Release-Notizen und reproduzierbar gebaute Artefakte. Erweiterungs-ZIP und Native-Host-Installer getrennt paketieren; keine lokalen Pfade oder Konfigurationen übernehmen.
2. Chrome Web Store: die Erweiterung als eigenes Manifest-V3-Paket. Zunächst private Tester oder nicht gelistete Beta, später öffentlich. Auch Beta-/Privatverteilung durchläuft die Store-Prüfung. Listing, Zweck, Berechtigungsbegründung, Datenschutzangaben, Symbole, Screenshots und nachvollziehbare Testanleitung vorbereiten.
3. Native-Dienst: eigener versionierter Windows-Installer mit Laufzeit und freigegebenem Agenten, registrierter Store-Erweiterungs-ID, Update-/Deinstallationsweg und verständlicher Verbindungsdiagnose. Der Web Store installiert keinen lokalen Native-Messaging-Host. Installation muss ohne Checkout von AIGCF und Bolo funktionieren; der jetzige Entwicklungslauncher erfüllt dies noch nicht.
4. Vor öffentlicher Beta den ausdrücklich freigegebenen Adapter für die öffentliche Bolo-Seite ergänzen. Der aktuelle Prototyp akzeptiert ausschließlich die lokale Pilotseite. Keine pauschale Berechtigung für alle Websites hinzufügen.

Empfohlener Bedienablauf: Erweiterung aus dem Store installieren, bei fehlendem Dienst einen klaren Installer-Link anzeigen, danach die Spielseite ausdrücklich verbinden. Die Browser-KI bleibt ohne Zusatzinstallation nutzbar. Neue Store-Identität von der lokalen entpackten Test-ID unterscheiden und in `allowed_origins` exakt binden.

Offizielle Referenzen (geprüft 16.12.2026):

- [Native Messaging und Hostinstallation](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)
- [Store-Veröffentlichung und Review](https://developer.chrome.com/docs/webstore/publish/)
- [Private, nicht gelistete und öffentliche Verteilung](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution)

Noch kein Store-Upload, keine Store-Einreichung und keine GitHub-Veröffentlichung dieses Prototyps erfolgt.

## Eigene Erweiterungsversion

Die Chrome-Erweiterung beginnt als eigenständige Beta mit **0.1.0**. Ihre Pflegequelle ist `dev/pilots/bolo-native/RELEASES.json`; `manifest.json` enthält die dazu passende Chrome-Version. AIGCF und der lokale Dienst behalten ihre eigene Versionsfolge im Projektstamm. Das Native-Messaging-Protokoll bleibt unabhängig davon `aigcf-bolo-native/1`. `npm run check` und `npm run beta:prepare` erkennen Versionsabweichungen. Die Beta-ZIP enthält die eigene Release-Historie; `preparation.json` nennt `extensionVersion` und `serviceVersion`. Jeder Eintrag braucht Datum und Uhrzeit. Fehlt ein eigener Zeitpunkt, gilt die Zeit des vorherigen Eintrags plus eine Minute. Das Datum ist keine Store-Einreichung.

## Eigenständig installierbare Windows-Beta ab Dienst 0.16.0

`npm run beta:prepare` erzeugt unter `dist/native-beta/0.16.0/` zwei getrennte ZIP-Dateien samt SHA-256-Prüfsummen. Eine bereits vorhandene Ausgabe erst ausdrücklich archivieren. Der Dienst enthält die geprüfte Windows-x64-Node-Laufzeit und die Referenzregeln. Es werden weder ein Node-Setup noch AIGCF-/Bolo-Checkouts benötigt. Andere Betriebssysteme sind in dieser Beta nicht paketiert.

1. `aigcf-chrome-beta.zip` entpacken und bis zur Store-Freigabe in `chrome://extensions` als entpackte Erweiterung laden.
2. `aigcf-native-windows-x64.zip` vollständig entpacken. `Install.cmd` starten; die im Erweiterungs-Popup angezeigte ID eingeben. Standardziel ist `%LOCALAPPDATA%/AIGCF/NativeService`, Registrierung nur im Benutzerkonto. Der Dienst wird bei Bedarf von Chrome gestartet; kein Hintergrunddienst und kein offener TCP-Port.
3. Im Popup „Lokalen Dienst prüfen“ aufrufen. Auf der unterstützten Bolo-Seite das Popup öffnen und den Tab ausdrücklich freigeben. Im Spiel „Lokaler Dienst (Chrome-Erweiterung)“ wählen und starten; B, Pause und manuelle Übernahme bleiben verfügbar.
4. Nach Seitenneuladen erneut freigeben. Nach einem Verbindungsfehler liegt die Steuerung wieder beim Menschen; der Startknopf verbindet erneut.

Die Beta ist nicht signiert. Der Installer ändert keine systemweite PowerShell-Ausführungsrichtlinie. Falls die lokale Richtlinie Skripte verhindert, muss der Betreiber die Herkunft prüfen und seine lokale Freigabe selbst vornehmen. Es gibt keinen eingebauten Policy-Bypass.

`install.ps1 -Action Verify` prüft Dateien und Registrierung. Ein weiteres Paket wird in einem eigenen Versionsordner installiert; `-Action Rollback` aktiviert den vorherigen Stand. `Uninstall.cmd` entfernt die Registrierung und unveränderte installierte Dateien; zusätzliche oder geänderte Dateien bleiben erhalten. Bei einem eigenen `-InstallRoot` denselben Pfad auch für Verify/Rollback/Uninstall angeben. Eine vorhandene fremde oder alte Entwicklungsregistrierung wird nicht stillschweigend ersetzt.

Der lokale Agent ist zunächst der Referenz-Regelbot, kein zusätzlich trainiertes Modell. Die bestehenden Optionen Regelbot und trainiertes Modell laufen weiterhin im Browser. Der öffentliche Bolo-Adapter ist lokal integriert; seine Veröffentlichung bleibt ein separater Schritt über den bestehenden Bolo-Gulptask.

Automatisierte Abnahme: erst `npm test`, danach `npm run beta:prepare`, `node dev/tools/verify-native-install.mjs` und mit `AIGCF_REFERENCE_ROOT` sowie `AIGCF_BOLO_ROOT` dann `npm run test:native-browser`. Nicht parallel ausführen: die allgemeinen Exporttests erneuern `dist/`. Die Browserprüfung nutzt ein isoliertes Edge-Profil mit derselben Chromium-Native-Messaging-Implementierung, eigener temporärer Edge-Registrierung und ausschließlich lokalen Dateien unter der nachgebildeten öffentlichen HTTPS-Origin. Der echte Chrome-Bedientest des ursprünglichen Prototyps ist oben getrennt dokumentiert.

## Lokale Abnahme der eigenständigen Beta am 16.12.2026

- AIGCF: 67 Tests bestanden, keine Fehler; drei optionale Replay-/Trainingsprüfungen ohne Referenzvariable ausgelassen. Native Framing-, Herkunfts- und Versionsprüfungen ausgeführt.
- Eigenständiger Installer: Installation in einem Pfad mit Leerzeichen, Prüfsummen, gebündelte Laufzeit ohne Bolo-Checkout, Update, Rollback, Ablehnung manipulierter Pakete und Deinstallation mit Erhalt zusätzlicher Dateien bestanden.
- Isoliertes Chromium/Edge mit tatsächlich installiertem Paket: Start, Pause, Fortsetzung, Abbruch, manuelle Übernahme, Host-Absturz, Rechteentzug, Erweiterungsabbruch und fehlende Erweiterung bestanden. Bestehende Chrome-Registrierung erhalten; Testregistrierungen wieder entfernt.
- Öffentlicher Bolo-Adapter mit lokal ausgelieferten Dateien unter der öffentlichen Origin: native Aktionen, Start/Pause/Fortsetzung/manuelle Übernahme und Popup-Dienstprüfung bestanden.
- Bestehende Bolo-Browser-KI: vier Tests für Regelbot/Modell mit 0 und 45 ms Verzögerung bestanden.
- ZIP-Inhalte, Prüfsummen, getrennte Versionen und Ausschluss lokaler Arbeitsdaten geprüft. Die gebündelten Referenzregeln stimmen mit der dokumentierten Bolo-Pflegequelle überein.

Die abschließenden Beta-Tests wurden in einem isolierten Edge-Profil durchgeführt. Die frühere echte Chrome-Prüfung betraf den vorherigen Prototyp. Noch keine Store-ID, Store-Einreichung oder Live-Veröffentlichung dieser Beta.

## Registrierungskorrektur ab Dienst 0.16.1

Aus einer paketierten Desktop-Umgebung kann Windows AppData-Dateizugriffe in einen Paket-Cache umleiten. Der Installer ermittelt deshalb die tatsächlichen Dateipfade über geöffnete Dateihandles und verwendet sie für Chrome-Registrierung, Hostmanifest und Starter. Die Freigabe bleibt auf genau die installierte Erweiterungs-ID beschränkt.

Mit dem korrigierten Installer repariert `powershell.exe -NoProfile -File install.ps1 -Action Repair` eine vorhandene eigene Installation ohne erneutes Kopieren der Laufzeit. Danach `-Action Verify` ausführen. Bei einem eigenen Installationsziel jeweils `-InstallRoot` ergänzen. Verify prüft zusätzlich Hostname, Transport, physischen Manifest-/Starterpfad und die exakte Erweiterungs-ID. Eine fremde Registrierung wird weiterhin nicht überschrieben.

Am 16.12.2026 wurde die vorhandene Installation lokal repariert und in echtem Chrome auf der veröffentlichten Bolo-Seite geprüft: Dienstverbindung, Start, Pause, erneuter Start und manuelle Übernahme erfolgreich. Die Prüfung verwendete den Referenz-Regelbot des lokalen Dienstes; sie belegt kein Online-Lernen. Kein Chrome-Web-Store-Upload oder Einreichen.

## Modellauswahl ab Dienst 0.17.0 / Erweiterung 0.2.0

Bolo bietet getrennte Optionen für den lokalen Regelbot und das lokale trainierte Modell. Die Auswahl gilt für eine Sitzung; Wechsel, Pause und manuelle Übernahme schließen den bisherigen Hostprozess. Der Modellmodus überträgt das versionierte Profil `bolo-counterfactual/3` mit Ball, Schläger, acht Hindernisabständen, Stillstandsmerkmalen und Bewegung. Ein alter Dienst oder unvollständige Beobachtungen führen zum Abbruch, niemals zum stillen Ersatz durch den Regelbot.

Das Dienstpaket enthält das bereits in Bolo veröffentlichte Modell `counterfactual-classifier-001`. Herkunft und SHA-256 stehen in `dev/pilots/bolo-native/model-provenance.json`; der Paketbau prüft die Datei. Die Inferenz verwendet dieselbe `CreatePolicy`-Implementierung wie der Browser. Die Gewichte bleiben eingefroren; kein Online-Lernen, keine neue Trainingseinheit und keine behauptete Verbesserung der Spielstärke. Browser-Regelbot und Browser-Modell bleiben unabhängig davon verfügbar.

Abnahme am 16.12.2026: 69 AIGCF-Tests erfolgreich, drei optionale Replay-/Trainingstests ohne Referenzkonfiguration übersprungen. Native-Host-Parität mit der Browserpolicy für 32 Beobachtungen einschließlich Hindernissen, Stillstand und Ballverlustsituationen geprüft. Isolierter Chromium-Test prüft beide Dienstvarianten einschließlich Pause, Fortsetzen und manueller Bewegung nach Übernahme. Installerprüfung erfolgreich. Bolo 2.6.0 über `publish:classic1986` veröffentlicht (Commit `592e7466d94074dbf780c3568c6da03b5e9f6707`). Im echten Chrome nach erneutem Laden/Wiederherstellen: beide Dienstvarianten auf der öffentlichen Seite verbunden, gestartet, pausiert, fortgesetzt und manuell übernommen. Frühere Chrome-Abbrüche während der Bedienprüfung wurden beobachtet; ihre Ursache ist nicht abschließend bestimmt. Dienst 0.17.0 und Erweiterung 0.2.0 sind lokal installiert. Die entsprechenden GitHub-Beta-Downloads werden über die bestehenden Gulptasks veröffentlicht; keine Store-Einreichung.

## Untersuchung der Chrome-Abbrüche und Tab-Verbindungen

Die lokale Crashpad-Auswertung vom 16.12.2026 belegt zwei tatsächliche Browserprozess-Abbrüche um 16:35:38 und 16:41:34 (Chrome 143.0.7499.170). Beide zeigen Exception 0x80000003 an derselben Stelle chrome.dll+0xea9a65. In beiden Berichten war Windows-UI-Automation aktiv. Die Absturzdateien bleiben ausschließlich lokal. Ohne symbolisierten Stack ist die genaue Ursache offen; diese Befunde belegen weder einen Modellfehler noch einen Fehler im Native-Messaging-Host.

Ein separater, reproduzierbarer Verbindungsfehler betrifft die erneute Tabfreigabe nach einem Erweiterungsupdate: Der bisherige globale Installationsmarker verhinderte eine erneute Einrichtung der Inhaltsbrücke. Ab Erweiterung 0.2.1 ersetzt eine erneute ausdrückliche Freigabe den alten Nachrichtenlistener und Port und beendet die bisherige Sitzung. Späte Nachrichten der alten Sitzung werden verworfen. Für noch offene Tabs mit der alten, nicht entfernbaren Brücke fordert das Popup einmalig Seitenneuladen und erneute Freigabe an. Das ist keine automatische Tabfreigabe.

Prüfungen: Regressionstest für Neuinstallation, Ersetzen einer vorhandenen Brücke, späte alte Nachrichten und den Legacy-Neuladehinweis; isolierter Chromium-Test für erneute Freigabe und Neustart beider Agenten; 10.000 sequenzielle Native-Messaging-Anfragen je Agent ohne Fehler. Allgemeine Projektprüfung: 70 Tests bestanden, drei optionale Replay-/Trainingstests übersprungen; die anschließend erweiterte Native-Testsuite besteht alle sieben Tests.

Bei regulärem Spielende oder manueller Übernahme wird die Dienstverbindung absichtlich geschlossen. Die gegenwärtige Bolo-Anzeige „Not connected…“ allein bedeutet deshalb keinen Fehler. Einen Verbindungsfehler meldet die KI zusätzlich als Fehlerzustand; Spielende anhand des Spielbilds beziehungsweise Menüs unterscheiden.

Technischer Hintergrund: [Chromiums Windows-UI-Automation](https://developer.chrome.com/blog/windows-uia-support-update?hl=en) und [Crashpad-Minidumpstrukturen](https://github.com/chromium/crashpad/blob/main/minidump/minidump_extensions.h). Diese Quellen erklären die Mechanismen, nicht die Ursache der beiden lokalen Abstürze.

Live-Nachprüfung auf Bolo 2.6.0 mit installiertem Dienst 0.17.0 / Erweiterung 0.2.0: drei Regelbot-Starts im Beobachtungsfenster von 4:19 Minuten, vier Modell-Starts in 4:11 Minuten. Die Fenster enthalten Spielenden und Menüzeiten, keine durchgehend aktive KI-Laufzeit. Verbundene Zustände und anschließende manuelle Zustände ohne KI-Fehler beobachtet; mehrfach Highscore-Menü nach Spielende. Keine Konsolenfehler und kein neuer Chrome-Crash. Ein manueller Regelbot-Zustand wurde bei sichtbarem Spielbild beobachtet; der genaue Auslöser dieses einzelnen Stopps wurde nicht erfasst. Dies ist daher kein Nachweis, dass jeder Stopp ausschließlich vom Spielende verursacht wurde. Die Korrektur 0.2.1 ist lokal als Paket vorbereitet und im isolierten Browser getestet, noch nicht in der persönlichen Chrome-Installation geladen oder auf GitHub veröffentlicht.

### Wiederverbindung nach Neuladen ab Erweiterung 0.2.2

### Optionale Fokusdiagnose ab lokalem Entwicklungsstand 0.2.3

Im Popup „Fokusdiagnose“ öffnen und „Lokale Diagnose aktivieren“ wählen. Vor dem Spielen das Popup schließen. Nach einer unerwarteten Pause das Popup erneut öffnen und das Protokoll ablesen. Das Öffnen des Popups kann selbst Fokusverlust erzeugen und wird als `popup-open` aufgezeichnet. Ausschalten löscht das Protokoll; standardmäßig bleibt es deaktiviert. Höchstens 100 Ereignisse in `chrome.storage.session`, keine URLs, Texte oder Spielaktionen und keine Übertragung.

`page-blur` mit `focused:false` bedeutet tatsächlichen Verlust des Dokumentfokus. Die Capture-Beobachtung sieht auch Fokuswechsel zwischen Seitenelementen (`focused:true`); diese allein belegen keine Fokuspause. `page-visibilitychange` mit `hidden:true` und `active-tab` helfen beim Tabwechsel. `browser-window-focus` mit `windowId:-1` bedeutet, dass Chrome keinen fokussierten Browserbereich meldet; die andere Anwendung lässt sich damit nicht identifizieren. Browserereignisse und Seitenmeldungen kommen über getrennte asynchrone Kanäle: Zeitstempel sind Empfangszeiten, kein lückenloser OS-Ereignistrace.

Live-Prüfung am 16.12.2026 auf Bolo 2.6.1 mit Dienst 0.17.1: Regelbot und Modell starteten und verbanden wieder nach Adressleisten- und Alt+Tab-Fokuswechsel. Beim Regelbot wurde `page-blur focused:false trusted:true` um 17:44:55.093 UTC aufgezeichnet, danach `page-close` und `native-close error:null` um 17:44:55.105 UTC. Beim Modell dieselbe Reihenfolge um 17:46:13.715–727 UTC. Keine Native-Fehlermeldung. Das Modell beendete eine unbeeinflusste Spielphase regulär. Die ältere ungeplante Pause ist ohne damalige Diagnose nicht rückwirkend eindeutig auf eine Anwendung zurückzuführen; kein behobener Modellfehler behauptet. Diagnose nach Prüfung ausgeschaltet, manuelle Steuerung wiederhergestellt.

### Verhalten der Reload-Freigabe

Neue Beta-Download-Releases verwenden beide unabhängigen Versionsnummern im Git-Tag, beispielsweise `v0.17.1-chrome-0.2.2`. So kann eine korrigierte Erweiterung mit unverändertem Dienst veröffentlicht werden, ohne ältere Downloadpakete zu überschreiben. `beta:prepare` und `beta:publish` bleiben die vorgesehenen Tasks.

Nach einmaliger Freigabe über das Symbol stellt die Erweiterung beim abgeschlossenen Neuladen desselben Bolo-Tabs die Inhaltsbrücke wieder her. Regelbot oder Modell anschließend wie gewohnt auswählen und starten. Es wird keine KI automatisch gestartet und keine alte Sitzung fortgesetzt. Bestehende Brücken werden beim Ladeereignis nicht ersetzt oder getrennt.

Die Erweiterung merkt Tab-ID und Herkunft nur in `chrome.storage.session`; dafür kommt die Berechtigung `storage` hinzu. Keine zusätzlichen Hostberechtigungen. Die Freigabe überlebt das Ruhen des Hintergrundprozesses, aber keinen Browserneustart. Tab schließen, zu einer nicht unterstützten Seite beziehungsweise anderen Herkunft navigieren oder entzogenes `activeTab` beenden die Wiederverbindungsfreigabe. Dann erneut ausdrücklich freigeben. Nach einem Erweiterungsupdate ebenfalls einmal neu freigeben.

Lokale Prüfung: Wiederherstellung ohne vorherige Freigabe ausgeschlossen, wiederholte Ladeereignisse ohne Sitzungstrennung, Hintergrundprozess-Neustart, fremde Navigation und verweigerte Skriptausführung geprüft. Der isolierte Browsertest lädt den öffentlichen Adapter für beide Agenten neu, ohne statische Inhaltsbrücke für dessen Herkunft; danach werden echte Native-Aktionen angewendet. Pause, Fortsetzen und manuelle Übernahme bleiben geprüft.

Live-Nachprüfung: Die vorhandene entpackte Chrome-Erweiterung lokal auf 0.2.2 neu geladen, Bolo 2.6.1 auf GitHub Pages einmal freigegeben. Nach zwei getrennten Seitenneuladungen konnten Regelbot und Modell jeweils ohne weitere Symbolleistenfreigabe verbinden. Beide Agenten pausiert, erneut gestartet und manuell übernommen. Dienst blieb 0.17.1. Keine Store-Einreichung und keine GitHub-Veröffentlichung dieser Korrektur.

### Historischer Prüfstand 0.2.1

Chrome zeigte nach dem Neuladen der vorhandenen entpackten Erweiterung die Version 0.2.1. Auf der öffentlichen Bolo-Seite 2.6.0 wurden nativer Regelbot und natives Modell mit dem installierten Dienst 0.17.0 erneut verbunden; Start, Pause, erneuter Start und manuelle Übernahme funktionierten bei beiden. Ein beobachteter Modellstopp führte zur Bestenliste nach Spielende. Der vorher beobachtete manuelle Stopp bei laufendem Spielfeld ließ sich in dieser Nachprüfung nicht eindeutig reproduzieren und bleibt ungeklärt. Keine Aussage über eine behobene Ursache ableiten.

Die lokale Bolo-Fassung 2.6.1 ergänzt sichtbare Stoppauslöser (Schaltfläche, B-Taste, Spielfeldklick, Fokusverlust, verborgener Tab, Menü, Spielende und Replay). Außerdem bezeichnet sie eine absichtlich beendete Sitzung nicht mehr als fehlende Tabfreigabe. Diese Adapteränderung ist noch nicht auf GitHub Pages veröffentlicht. Die Browser-Lebenszyklustests prüfen die Ursachenanzeige mit Regelbot und Modell einschließlich verzögerter Antworten. Es erfolgte keine Einreichung im Chrome Web Store.

### Live-Prüfung der veröffentlichten Bolo-Fassung 2.6.1

Mit Chrome-Erweiterung 0.2.1 wurden auf GitHub Pages beide nativen Agenten verbunden. Start, Pause, erneuter Start, manuelle Übernahme, Taste B, Spielfeldklick und Spielmenü lieferten die vorgesehenen Zustände und konkreten Stoppausgaben. Beim Modell wurden außerdem Agentenwechsel und ein reguläres Spielende samt Bestenliste beobachtet. Die Browser-Agenten blieben start- und stoppbar. Deutsche Stoppausgaben erschienen nach vollständigem Neuladen; die zuvor geöffnete Seite hatte noch den älteren Sprachkatalog.

Einschränkung: Bei angeschlossener Browserautomatisierung pausierte das Modell weder beim getesteten Tabwechsel noch beim Fokuswechsel in die Adresszeile. Dieser Teil ist nicht als bestanden zu werten; Ursache beziehungsweise Einfluss der Browsersteuerung ist noch nicht isoliert. Der frühere ungeklärte Stopp bei laufendem Spiel wurde nicht reproduziert. Keine Store-Einreichung. Lokaler Ergebnisbericht: `.local/bolo-2.6.1-live-check.json`.

### Fokusprüfung: lokale Regression und noch offener Realvergleich

Die Browser-Lebenszyklustests in Bolo prüfen nun zusätzlich `visibilitychange` sowie die Rückkehr zu Fokus beziehungsweise Sichtbarkeit: Die KI muss pausiert bleiben, bis ausdrücklich neu gestartet wird. Beide Browser-Agenten bestehen dies mit 0 und 45 ms Antwortverzögerung. Die native Integrationsprüfung prüft dieselben Ereignisse für Regelbot und Modell einschließlich unterbrochener Aktionsausgabe und erneutem Start; beide bestehen. Die Ereignisse dieser automatisierten Prüfungen sind simuliert und ersetzen keinen echten Tabwechsel.

Chrome bietet über das DevTools-Protokoll eine Emulation einer fokussierten und aktiven Seite (`Emulation.setFocusEmulationEnabled`). Dies ist eine mögliche Erklärung für das abweichende Verhalten unter Browsersteuerung, jedoch noch kein Nachweis der im vorigen Test aktiven Einstellung. Quelle: https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setFocusEmulationEnabled .

Der erste native Oberflächentest ohne angeschlossene Tabsteuerung wurde wegen paralleler Benutzerbedienung unterbrochen. Der nachfolgende Vergleich ist unten dokumentiert.

### Abgeschlossener Realvergleich ohne angeschlossene Browsersteuerung

Nach Freigabe zur ungestörten Bedienung wurden auf der öffentlichen Bolo-Seite 2.6.1 der native Regelbot und das native Modell mit Erweiterung 0.2.1 geprüft. Ausschließlich die native Chrome-Oberfläche wurde bedient; kein Spieltab wurde über DOM-/Browsersteuerung angebunden, keine Debugger-Infoleiste war vorhanden. Bei beiden Agenten pausierte der Wechsel in die Adresszeile (Strg+L) die KI sofort. Ein echter Wechsel zum Erweiterungstab und zurück (Strg+Umschalt+Tab, Strg+Tab) pausierte ebenfalls beide Agenten. Nach der Rückkehr blieben sie pausiert; erst ausdrücklicher Start beziehungsweise Taste B verband den Dienst erneut.

Die angezeigte Ursache war jeweils „AI paused because the game window lost focus.“ Auch beim Tabwechsel kann zuerst das blur-Ereignis auslösen; die erste Ursache bleibt erhalten. Die Spielsimulation selbst läuft bei einer KI-Pause weiter.

Damit ist der zuvor offene Fokus-/Tabvergleich im normalen Chrome-Betrieb bestanden. Das abweichende Verhalten war auf den Test mit aktiver Browsersteuerung begrenzt; eine bestimmte interne Emulationseinstellung der Steuerung wurde nicht ausgelesen. Keine Laufzeitkorrektur erforderlich. Die ergänzten automatisierten Fokus-/Sichtbarkeitstests bleiben als Regressionstests bestehen. Ergebnis: `.local/bolo-focus-native-ui-result.json`. Keine Store-Einreichung.
