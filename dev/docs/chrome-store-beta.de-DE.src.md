# Chrome-Web-Store-Beta – vorbereitete Einreichung

Status: lokal vorbereitet, **nicht hochgeladen und nicht eingereicht**.
Erweiterung 0.1.0; AIGCF/Windows-Dienst 0.16.0. Beide Versionsquellen bleiben getrennt.

## Store-Eintrag

Name: **AIGCF Local AI Beta**

Kurzbeschreibung: Verbindet Bolo nach ausdrücklicher Tab-Freigabe mit einem lokalen KI-Dienst.

Beschreibung für den Store:

Lass einen lokalen Agenten Bolo 1986 spielen. Gib die Spielseite über das Erweiterungssymbol frei, wähle im Spiel den lokalen Dienst und starte. Pause und manuelle Übernahme stehen jederzeit zur Verfügung.

Diese Windows-x64-Beta benötigt zusätzlich das separat installierte AIGCF-Dienstpaket. Es enthält seine Laufzeit; Node.js und ein Projektcheckout sind nicht erforderlich. Das Popup prüft die Verbindung und zeigt die Erweiterungs-ID für die Installation an.

Der mitgelieferte Agent ist ein Referenz-Regelbot. Er lernt während des Spiels nicht. Die vorhandene Browser-KI einschließlich des bereits trainierten Browser-Modells bleibt ohne Erweiterung nutzbar.

Spielbeobachtungen werden ausschließlich auf diesem Computer verarbeitet. Keine Cloud-Inferenz, Telemetrie, Benutzerkonten oder Aufzeichnung durch diese Erweiterung oder den lokalen Dienst.

Englischer Beschreibungsvorschlag:

Connect Bolo 1986 to an AI agent running on your own computer. Explicitly enable the current game tab, select the local service in Bolo, and start. Pause or take over manually at any time.

This Windows x64 beta requires the separate AIGCF native service package. Its runtime is included; no Node.js installation or project checkout is required. The popup checks connectivity and displays your extension ID.

The included agent is a reference rule bot, with no learning during play. The existing browser bot and offline-trained browser model remain usable without the extension. Game observations stay on your computer. The extension and service have no cloud inference, analytics, accounts or recording.

## Zweck und Berechtigungen

Einziger Zweck: Verbindung einer ausdrücklich freigegebenen Bolo-Spielseite mit dem lokalen AIGCF-Agenten.

| Berechtigung | Konkrete Verwendung |
| --- | --- |
| activeTab | Nach dem Klick auf das Symbol die URL des aktuellen Tabs prüfen und zeitlich begrenzten Zugriff erhalten. |
| scripting | Nach der zusätzlichen Schaltfläche zur Tab-Freigabe die mitgelieferte Nachrichtenbrücke in genau diesen unterstützten Tab einfügen. |
| nativeMessaging | Den separat installierten lokalen Host starten und strukturierte Beobachtungen/Aktionen austauschen. |
| storage | Bereits ausdrücklich freigegebene Tab-IDs und ihre Herkunft ausschließlich in `chrome.storage.session` merken, um die Inhaltsbrücke nach Neuladen wiederherzustellen. Kein Sync, keine dauerhafte Speicherung von Spiel- oder Personendaten. |

Keine allgemeinen Host-Berechtigungen, kein automatisches Content-Script im Store-Paket, kein nachgeladener Erweiterungscode. Der lokale Dienst verwendet die mitgelieferten Regeln und öffnet keinen Netzwerkport.

Datenschutzerklärung: chrome-privacy.de-DE.src.md. Im Dashboard die tatsächliche lokale Verarbeitung von Tab-URL und Spielbeobachtungen angeben; keine Behauptung, dass überhaupt keine Daten verarbeitet würden. Keine Weitergabe an Dritte und keine serverseitige Sammlung durch Erweiterung oder Dienst. Das Netzwerkverhalten der Bolo-Webseite ist davon getrennt.

## Prüfanleitung für die Store-Prüfung

1. Windows x64 verwenden. Dienst-ZIP vollständig entpacken und Install.cmd starten. Die im Popup angezeigte ID dieser Store-Erweiterung eingeben.
2. „Lokalen Dienst prüfen“ muss den Referenz-Regelbot als bereit melden.
3. https://mamekudz.github.io/Bolo-Orignal-1986/ öffnen. Die veröffentlichte Seite muss vor der Einreichung den neuen lokalen Dienst als Auswahl anbieten.
4. Über das Symbol den Tab freigeben. Im Spiel den lokalen Dienst wählen und starten. Pause, Fortsetzung, manuelle Übernahme und Taste B prüfen.
5. Den nativen Hostprozess beenden: Der Bot stoppt und gibt die Steuerung frei. Erneutes Starten verbindet wieder.
6. Ohne Dienstinstallation eine verständliche Meldung prüfen. Die bestehende Browser-KI muss weiter verwendbar sein. Kein Konto erforderlich.

## Pakete und Materialien

npm run beta:prepare erzeugt die getrennten Erweiterungs- und Dienst-ZIPs, Prüfsummen und preparation.json mit beiden Versionsnummern. Nur aigcf-chrome-beta.zip ist das spätere Store-Uploadpaket. Das Node-Binary gehört ausschließlich zum separat verteilten Dienst. Die Erweiterung enthält ihr 128-Pixel-Symbol. Die Browserprüfung erzeugt echte Bedienungsaufnahmen für die Store-Materialien. Testaufnahmen nicht als Aufnahme einer bereits live veröffentlichten Version darstellen.

## Vor der späteren Einreichung noch erforderlich

- Bolo-Adapter und Dienst-Download über die bestehenden Veröffentlichungswege tatsächlich veröffentlichen und die Download-URLs prüfen.
- Eintrag im gewünschten Chrome-Entwicklerkonto anlegen; die dabei zugewiesene Store-ID mit der nativen Installation prüfen. Keine ID erfinden.
- Öffentlich erreichbare Datenschutz- und Hilfeseiten bereitstellen, deren URLs im Store hinterlegen; Texte und Berechtigungsangaben auf den dann ausgelieferten Stand prüfen.
- Sichtbarkeit/Testerkreis für die Beta im Dashboard festlegen.
- Abschließende Bedienprüfung mit der tatsächlich vom Store zugewiesenen ID.

Das Paket wurde nicht an Google übermittelt. Ein bestehender lokaler Entwicklermodus-Eintrag hat eine andere ID als ein späterer Store-Eintrag.

## Offizielle Referenzen

- [Veröffentlichen im Chrome Web Store](https://developer.chrome.com/docs/webstore/publish)
- [Bilder und Screenshots](https://developer.chrome.com/docs/webstore/images)
- [Datenschutzangaben im Dashboard](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Datenschutzrichtlinie](https://developer.chrome.com/docs/webstore/program-policies/privacy)

Am 16.12.2026 geprüft. Die Angaben sind Vorbereitungsmaterial; eine Store-Freigabe wird dadurch nicht vorweggenommen.
