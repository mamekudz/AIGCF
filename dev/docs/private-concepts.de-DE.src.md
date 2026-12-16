# Interne Konzepte separat teilen

Interne Pflegequellen unter `dev/docs/internal/` bleiben aus dem öffentlichen AIGCF-Git und Export ausgeschlossen. Sie werden ausschließlich über die getrennten Tasks `private:prepare` und `private:publish` geteilt. Das feste Ziel ist `mamekudz/privateAIGCF`, Branch `main`. Beide Tasks benötigen Git und eine authentifizierte GitHub-CLI (`gh`); sie prüfen über GitHub, dass das Ziel tatsächlich privat ist.

Die lokale Konfiguration `.local/private-git.json` enthält `checkout` (Pfad einer separaten Arbeitskopie, relativ zur AIGCF-Wurzel oder absolut) und `files` (explizite Liste freigegebener Markdown-Dateien direkt unter `dev/docs/internal/`). Keine Zugangsdaten darin speichern. Die Arbeitskopie einmal aus dem vorhandenen privaten Repository klonen; keinen unabhängigen Verlauf initialisieren.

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
