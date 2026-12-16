# Datenschutz – AIGCF Local AI Beta

Diese Erklärung beschreibt die Chrome-Erweiterung 0.1.0 und den separat installierten lokalen AIGCF-Dienst 0.16.0.

Nach ausdrücklicher Freigabe prüft die Erweiterung die Adresse des aktuellen Tabs, um nur die unterstützte Bolo-Seite oder den lokalen Pilot zu verbinden. Sie überträgt den Spieltick, die Position und Bewegung des Balls sowie die Schlägerposition an den Dienst auf demselben Computer. Der Dienst berechnet begrenzte Schlägerbewegungen und sendet diese an die Spielseite zurück.

Diese Verarbeitung findet im Arbeitsspeicher statt. Erweiterung und Dienst zeichnen keine Partien auf, erstellen keine Nutzungsprofile und übertragen diese Daten nicht an den Herausgeber oder andere Server. Es gibt keine Analyse- oder Werbedienste, Benutzerkonten, Cloud-Inferenz oder Online-Training.

Der Installer speichert lokal die Programmdateien, ihre Prüfsummen, Versionsinformationen und die zugelassene Erweiterungs-ID. Im Benutzerkonto wird der Native-Messaging-Host registriert. Diese Daten werden für Start, Prüfung, Update, Rückschaltung und Deinstallation benötigt.

Die Verbindung endet bei Pause, Abbruch, Schließen der Seite oder einem Verbindungsfehler. Der Benutzer kann jederzeit manuell übernehmen und die Erweiterung über Chrome entfernen. Uninstall.cmd entfernt die native Registrierung und unveränderte installierte Programmdateien; zusätzlich angelegte oder veränderte Dateien bleiben erhalten.

Die Bolo-Webseite selbst sowie Chrome und der Chrome Web Store sind getrennte Angebote. Deren eigene Netzwerkaufrufe und Datenverarbeitung werden durch diese Erklärung nicht beschrieben.

Projekt und öffentliche Kontaktmöglichkeit: [AIGCF auf GitHub](https://github.com/mamekudz/AIGCF).
Die Erklärung muss vor der Store-Einreichung öffentlich erreichbar veröffentlicht und im Dashboard verlinkt werden.
