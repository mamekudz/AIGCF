# Interne Konzepte separat teilen

Interne Pflegequellen unter `dev/docs/internal/` bleiben aus dem öffentlichen AIGCF-Git und Export ausgeschlossen. Sie werden ausschließlich über die getrennten Tasks `private:prepare` und `private:publish` geteilt. Das feste Ziel ist `mamekudz/privateAIGCF`, Branch `main`. Beide Tasks benötigen Git und eine authentifizierte GitHub-CLI (`gh`); sie prüfen über GitHub, dass das Ziel tatsächlich privat ist.

Die lokale Konfiguration `.local/private-git.json` enthält `checkout` (Pfad einer separaten Arbeitskopie, relativ zur AIGCF-Wurzel oder absolut) und `files` (explizite Liste freigegebener Markdown-Dateien direkt unter `dev/docs/internal/`). Zusätzlich sind ausschließlich die drei API-Snapshots `dev/docs/internal/oxyd-api/API-de.md`, `commands.json` und `openapi.json` zulässig. Keine beliebigen JSON-Dateien oder Unterverzeichnisse freigeben. Diese Ausnahme ändert weder die öffentliche Freigabeliste noch die npm-Paketgrenze. Keine Zugangsdaten darin speichern. Die Arbeitskopie einmal aus dem vorhandenen privaten Repository klonen; keinen unabhängigen Verlauf initialisieren.

```json
{
    "checkout": ".local/private-repository",
    "files": ["dev/docs/internal/agenten-konzept.de-DE.src.md"]
}
```

1. `npx gulp private:prepare` prüft Root, Branch, beide Remote-Richtungen und Privatsichtbarkeit und kopiert die freigegebenen Quellen in die saubere private Arbeitskopie. Der Index bleibt unverändert.
2. Änderungen in dieser Arbeitskopie ansehen. Bei dort vorhandenen Änderungen bricht die Vorbereitung ab, damit keine Bearbeitung überschrieben wird. Einen alten vorbereiteten Stand gezielt abgleichen, bevor neu vorbereitet wird.
3. `npx gulp private:publish` prüft den vorbereiteten Stand gegen die Pflegequellen, nimmt ausschließlich freigegebene Dateien in den Index auf, erstellt bei Änderungen einen Commit und pusht ohne Force nach `main`. Der Task kann bei unverändertem Stand einen zuvor fehlgeschlagenen Push wiederholen. Bei zwischenzeitlichen Remote-Änderungen den separaten Checkout zunächst regulär abgleichen.

Die Tasks verwenden dieselbe lokale Schreibsperre wie andere Veröffentlichungen. Fremde vorgemerkte Dateien, abweichende Indexinhalte, falsche Remotes und veränderte Dateien außerhalb der Freigabeliste führen zum Abbruch. Die öffentliche Veröffentlichung führt keinen privaten Task aus. Vorbereitung allein teilt noch keine Dokumente.

Mitarbeiter werden gesondert in den Zugriffseinstellungen des privaten GitHub-Repositorys eingeladen. Sie müssen die Einladung annehmen. Es gibt keine private Unterordnerfreigabe innerhalb des öffentlichen AIGCF-Repositorys.

## NAS-Sicherung beider Repositories

`npx gulp backup:nas` sichert auch `.local/private-repository` einschließlich `.git` (Historie, Branches, Remotes und lokale Git-Konfiguration), nicht eingecheckte Dateien, `.local/private-git.json` und die internen Pflegequellen. `.local` ist eingeschlossen; nur `.local/backup-verification` bleibt als Wiederherstellungs-Testbereich ausgeschlossen. Das NAS-Ziel muss privat bleiben. Git-Zugangsdaten aus dem Windows-Anmeldedatenspeicher gehören nicht zur Projektkopie.

Vor dem Kopieren prüft der Task die konfigurierte private Arbeitskopie mit `git fsck --full`. Sie muss innerhalb der eingeschlossenen Projektordner liegen, eine eigene `.git`-Verzeichnisstruktur besitzen und ohne Junctions, symbolische Links, Git-Worktree-Verweise oder externe Objektablagen auskommen. Fehlende oder ungeeignete konfigurierte Checkouts brechen die Sicherung ab. Öffentliche Clones ohne private Konfiguration und ohne private Arbeitskopie bleiben unterstützt. Absolute interne Checkoutpfade müssen nach einem Umzug in `.local/private-git.json` angepasst werden; relative Pfade sind portabler.

`npx gulp backup:check` führt dieselbe Vorprüfung und Robocopy mit `/L` aus, ohne zu kopieren. Die eigentliche Sicherung verwendet weiterhin `/E /XJ`, niemals `/MIR` oder `/PURGE`. Sie ist eine aktualisierte Dateikopie, kein versioniertes Archiv und keine atomare Momentaufnahme: während der Sicherung nicht parallel im privaten Repository schreiben. Ältere Dateien auf dem Ziel bleiben erhalten. Für historische Kontextstände dient zusätzlich der zentrale Kontext-Snapshot.

Eine Wiederherstellung zuerst isoliert unter `.local/backup-verification` prüfen: Konfiguration, Arbeitsdateien und `git fsck --full` sowie `git log` der privaten Kopie kontrollieren. GitHub-Zugriff anschließend separat einrichten; die NAS-Sicherung veröffentlicht nichts.
