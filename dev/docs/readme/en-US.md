> **AI / TDM:** Rights to mine protected AIGCF material for AI training are reserved, subject to LICENSE and its exceptions. Erlaubte private Agentenexperimente bleiben erlaubt. [Policy](TDM_POLICY.md) · [Machine-readable declaration](AI_POLICY.json).

> **License / Nutzungsrechte:** Free access is not permission to reuse code or assets. Kostenloser Zugang erlaubt keine freie Übernahme von Code oder Spielinhalten. See / siehe [LICENSE](LICENSE), [RIGHTS.md](RIGHTS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

# AIGCF

<img src="assets/logo.svg" alt="AIGCF logo" width="112" height="112">

**In development.** AIGCF is not yet a complete framework. Since 0.3.0 it includes an executable core migrated from OxydClassics alongside project tools and documentation: step-based sessions, permissions, an operation registry, replay verification, isolated predictions and local practice reports. Version 0.4.0 added local REST, WebSocket and MCP stdio interfaces with a shared proxy bridge. The [shared Python client](dev/docs/python.de-DE.src.md) has been available since 0.5.0. Version 0.6.0 added a [real-time clock and timing measurements](dev/docs/timing.de-DE.src.md) through explicit adapter capabilities. Bolo 1986 is the first complete reference pilot; other engines and native systems are long-term targets. Further extensions are being migrated incrementally.

## Project description

**AIGCF — AI Game Challenge Framework** aims to provide a shared, engine-independent foundation for developing, training, testing and comparing AI agents in games under documented conditions. It starts from the AI Challenge functionality in [OxydClassics](https://github.com/mamekudz/OxydClassics). AIGCF will make its reusable components available to other games and different AI clients.

A game adapter connects each engine to the framework. It describes capabilities, permitted inputs, observations, timing and results. The shared layer manages sessions, permissions, communication, recordings and evaluation. Developers can then use the same tools across games while each game retains its own rules and presentation.

The planned migration scope follows the existing reference project:

- **Agents and interfaces:** a shared operation registry, REST, WebSocket, MCP and Python integration.
- **Controlled game access:** sessions, observation and control, permission profiles, revocation and cancellation.
- **Reproducible experiments:** seeds, defined input and timing budgets, versioned conditions and separate training and evaluation runs.
- **Replays and analysis:** recording, independent replay, regression checks, comparison views and suitable heatmaps.
- **Comparisons and challenges:** practice reports, separate scoring categories, participants, matchmaking and multiplayer workflows.
- **Training and transfer:** reusable solution-verification and strategy-comparison workflows; game-specific strategies remain with the adapter.

This list describes the overall planned migration scope. The [migration documentation](dev/docs/migration.de-DE.src.md) describes the available initial core, its limitations and an executable example. Since 0.8.0, Bolo and OxydClassics use the local AIGCF package dependency; compatibility facades preserve existing import paths. In particular, local practice reports are not equivalent to independently verified official competition results. Game assets, private configuration, personal recordings and confidential tasks are not included in the general framework core.

## Try Bolo in your browser

[Play Bolo Classic 1986](https://mamekudz.github.io/Bolo-Orignal-1986/) · [Bolo repository](https://github.com/mamekudz/Bolo-Orignal-1986)

The Bolo example demonstrates AIGCF's local browser integration. Use the AI controls to start or pause the rule-based bot, or take over manually. The bot runs locally in the browser without an AI service. It uses fixed rules and is not yet a trained or self-learning model. AI-assisted games do not submit human highscores.

Starting with Bolo 2.2.0, **B** also switches between the bot and manual control, including while the mouse is locked. The published Pages version may lag behind local development.

## Local development

Install Node.js 22 or later and Git; the complete tests also require Python 3.10 or later (set `AIGCF_PYTHON` if needed). Then run in the project root:

```sh
npm ci
npm run build
npm test
npm run test:challenge
npm run test:transport
npm run test:python
npm run test:clock
npm run tasks
```

`npm start` serves the generated README as a local document preview; its URL appears in the log. `npm stop` stops only that preview. An adapter explicitly starts a local framework service using `Listen`; the [transport documentation](dev/docs/transports.de-DE.src.md) covers REST, WebSocket and MCP. The document preview does not start a game adapter.

| Task | Command |
| --- | --- |
| Project information and release history | `npx gulp info releases` |
| Git status and publication target | `npx gulp git:status` |
| Verify tools and dependencies | `npx gulp check:dependencies` |
| Check sources, versions and catalogs | `npm run check` |
| Show documentation changes | `npx gulp docs:diff` |
| Generate README | `npm run docs` |
| Report missing translations | `npx gulp i18x:check` |
| Generate local translation report | `npx gulp i18x:extract` |
| Create / verify public package | `npx gulp export` / `npx gulp export:check` |
| Prepare Git publication | `npx gulp git:prepare` |
| Clean generated temporary files | `npx gulp clean` |

The [project instructions](CLAUDE.md) are binding. The central [release history](RELEASES.json) determines the version; package files are checked against it. The [public file list](dev/public-files.json) controls the contents of `dist/public/`. A SHA-256 manifest makes the export verifiable.

## Documentation and languages

The German maintenance source is `dev/docs/readme/de-DE.src.md`; `de-DE.md` records the last translated German version. `en-US.md` contains the English edition. The build assembles the public README with English first. Additional documentation languages remain outstanding: es-ES, fr-FR, ja-JP, ko-KR, ru-RU and zh-CN.

Program text separately uses en-US as its i18x source language. Target languages are de-DE, en-US, es-ES, fr-FR, ja-JP, ko-KR, ru-RU and zh-CN. Missing translations are reported and fall back to English at runtime. The report in `.local/i18x-report.json` does not automatically translate anything or modify translation baselines.

The [German handbook foundation](dev/docs/handbook/de-DE.src.docx) covers the project purpose, migration scope, architecture boundaries, local setup and migration checks. It is maintained directly in Word. Translated Word editions and the German translation baseline have not been created yet. Markdown and PDF will later be generated from each Word language edition; this requires Pandoc and LibreOffice in PATH. The complete workflow is documented in the project instructions.

## Backup and publication

For `npx gulp backup:nas` on Windows, set `MU_NAS_BACKUP` to a dedicated absolute destination directory. Robocopy backs up incrementally without deleting extra destination files and excludes dependencies, runtime data and temporary build artifacts.

`npx gulp git:prepare` leaves the Git index unchanged. Only the explicitly invoked `npx gulp git:publish` task commits and pushes to `mamekudz/AIGCF`, branch `main`. Unknown staged files and mismatched repository targets cause an error. Setup does not perform a push.

Keep server configuration private in `.local/server.json`: `host` is an SSH host alias, `root` is a dedicated absolute Linux path, and `healthUrl` is the HTTPS URL of the published `manifest.json`. Keys remain outside the project. The Linux target requires SSH/SCP, Bash, tar, flock, sha256sum and GNU mv, plus an existing web server mapping to `current`. No AIGCF server destination has been configured yet.

`server:prepare` validates and packages locally. `server:status` reads the server state. Only `server:publish` uploads and activates a release, verifies its HTTPS hash and automatically restores the previous release on failure; `server:rollback` restores the previous version. Old releases are retained. These tasks do not install a framework service yet. Live deployment is outside the setup scope.

## i18x tooling

Like microGulp, AIGCF uses the unmodified parser copy from i18xe-sync 1.6.0 without installing the full npm package and its old HTTP dependencies. Its provenance and hashes are recorded in [dev/vendor/provenance.json](dev/vendor/provenance.json). Runtime translation uses `gulp-mu-gulp-api`. The parser and task runtime run in separate processes. No server synchronization takes place.

## Local Bolo browser pilot

Since 0.7.0 a small rule-based Bolo bot runs in a browser worker with start, pause, abort and manual takeover. It uses the existing tracking rules, a limited research profile and unchanged game physics. No model training has been performed. Setup, observation schema and local checks: [Bolo pilot](dev/docs/bolo-pilot.de-DE.src.md).

Internal concepts remain separate from the public export. The `private:prepare` and `private:publish` tasks transfer explicitly approved documents into a verified private repository; see [private concept maintenance](dev/docs/private-concepts.de-DE.src.md).

## Package integration

Since 0.8.0, Bolo and OxydClassics use the local AIGCF package dependency. Shared course evaluation, leaderboards, heatmaps and multiplayer workflows have been migrated into the framework. Adapters and private host configuration remain in the games. Bolo's published GitHub Pages edition offers a local browser rule-based bot with manual takeover. [Installation, package boundaries and acceptance checks](dev/docs/integration.de-DE.src.md).
