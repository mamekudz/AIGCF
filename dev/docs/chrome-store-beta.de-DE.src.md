# Chrome-Web-Store-Beta – vorbereitete Einreichung

Status: Store-Entwurf angelegt (ID `ljfhomialieanjhfopfnflmddemldlhe`), **zur Überprüfung eingereicht**. Erweiterung 0.2.4 aktualisiert die Produktbeschreibung; Laufzeit und unterstützte Seiten bleiben unverändert.
GitHub-Beta: Erweiterung 0.2.4 mit optionaler Fokusdiagnose und AIGCF/Windows-Dienst 0.17.1. Beide Versionsquellen bleiben getrennt. Die Einreichung wurde am 16.12.2026 durch die vom Benutzer gezeigte Store-Bestätigung belegt; eine Freigabe ist noch nicht bestätigt.

## Store-Eintrag

Name: **AIGCF Local AI Beta**

Kurzbeschreibung: Verbindet Spiele mit AIGCF-Anbindung mit lokaler KI. Erster unterstützter Pilot: Bolo 1986.

Beschreibung für den Store:

Verbinde Spiele mit AIGCF-Anbindung mit einem lokalen KI-Dienst. Diese Beta unterstützt zunächst Bolo 1986 als ersten Piloten. Gib die Spielseite über das Erweiterungssymbol frei, wähle im Spiel den lokalen Dienst und starte. Pause und manuelle Übernahme stehen jederzeit zur Verfügung.

Diese Windows-x64-Beta benötigt zusätzlich das separat installierte AIGCF-Dienstpaket. Es enthält seine Laufzeit; Node.js und ein Projektcheckout sind nicht erforderlich. Das Popup prüft die Verbindung und zeigt die Erweiterungs-ID für die Installation an.

Wählbar sind Referenz-Regelbot und offline trainiertes Modell. Beide lernen während des Spiels nicht. Die vorhandene Browser-KI bleibt ohne Erweiterung nutzbar.

Spielbeobachtungen werden ausschließlich auf diesem Computer verarbeitet. Keine Cloud-Inferenz, Telemetrie, Benutzerkonten oder Spielaufzeichnung durch diese Erweiterung oder den lokalen Dienst. Eine optionale, auf die Browsersitzung begrenzte Fokusdiagnose protokolliert bis zu 100 technische Ereignisse lokal; keine Übertragung.

Englischer Beschreibungsvorschlag:

Connect games with AIGCF integration to an AI agent running on your own computer. This beta currently supports Bolo 1986 as its first pilot. Explicitly enable the current game tab, select the local service in Bolo, and start. Pause or take over manually at any time.

This Windows x64 beta requires the separate AIGCF native service package. Its runtime is included; no Node.js installation or project checkout is required. The popup checks connectivity and displays your extension ID.

Choose a reference rule bot or an offline-trained model; neither learns during play. Existing browser agents remain usable without the extension. Game observations stay on your computer. There is no cloud inference, analytics, accounts or game recording. Optional session-only focus diagnostics retain up to 100 technical events locally without transmission.

## Zweck und Berechtigungen

Einziger Zweck: Verbindung ausdrücklich freigegebener Spiele mit AIGCF-Anbindung mit einem lokalen KI-Dienst. Derzeit ist Bolo 1986 der erste unterstützte Pilot; die Erweiterung akzeptiert weiterhin ausschließlich die bisherigen Bolo-Adressen.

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

## Veröffentlichungsstand und nächste Prüfung

- GitHub-Beta: https://github.com/mamekudz/AIGCF/releases/tag/v0.17.1-chrome-0.2.4.
- Store-Beschreibung auf Deutsch und Englisch, Berechtigungsbegründungen, Datenschutzlink und Prüfanleitung sind hinterlegt. Bilder und Publisher-Kontaktbestätigung wurden durch den Benutzer ergänzt.
- Die Store-Einreichung ist bestätigt; die endgültige Freigabe und Installation aus dem Store stehen aus. Der Benutzer meldete den Upload von 0.2.4; die Versionsanzeige der eingereichten Fassung wurde anschließend nicht unabhängig geprüft.
- Nach Freigabe die Store-Installation und Native-Messaging-Verbindung mit der Store-ID `ljfhomialieanjhfopfnflmddemldlhe` prüfen. Ein lokaler Entwicklermodus-Eintrag besitzt eine andere ID.

## Offizielle Referenzen

- [Veröffentlichen im Chrome Web Store](https://developer.chrome.com/docs/webstore/publish)
- [Bilder und Screenshots](https://developer.chrome.com/docs/webstore/images)
- [Datenschutzangaben im Dashboard](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Datenschutzrichtlinie](https://developer.chrome.com/docs/webstore/program-policies/privacy)

Am 16.12.2026 geprüft. Die Angaben sind Vorbereitungsmaterial; eine Store-Freigabe wird dadurch nicht vorweggenommen.
