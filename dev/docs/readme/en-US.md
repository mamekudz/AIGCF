> **AI / TDM:** Rights to mine protected AIGCF material for AI training are reserved, subject to LICENSE and its exceptions. Erlaubte private Agentenexperimente bleiben erlaubt. [Policy](TDM_POLICY.md) · [Machine-readable declaration](AI_POLICY.json).

> **License / Nutzungsrechte:** Free access is not permission to reuse code or assets. Kostenloser Zugang erlaubt keine freie Übernahme von Code oder Spielinhalten. See / siehe [LICENSE](LICENSE), [RIGHTS.md](RIGHTS.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

# AIGCF

Use the same controlled inputs and replay protocol to test game rules or compare agents across implementations. AIGCF takes a **game adapter, session specification and input sequence**, producing **observations, replay records and verification results**. The common protocol reduces duplicated test infrastructure; each adapter still supplies game rules, timing and state representation. Matching results require compatible seeds, versions and input/timing semantics. This is not a game-code translator or a proof that unrelated engines behave identically.

## Platform scope and evidence (0.35.1)

| Layer | Implemented / tested scope | Boundary |
| --- | --- | --- |
| Host | Node.js 22+; local Windows tests; process-agent/grid tests under Ubuntu 24.04 in WSL2 | macOS ARM64/WebKit results reported externally for 0.35.0; 0.35.1 retest remains open |
| Game connections | Adapter API, REST/WebSocket, MCP stdio, Python client; browser worker pilot | Engine-specific adapters and explicit capabilities required |
| Unity | 2022.3.13f1 Windows editor/player, IL2CPP player, WebGL/WASM; local browser and HTTPS/WSS fixtures | No mobile, console or arbitrary project acceptance |
| Unreal | 5.8.4 Windows editor, packaged player, PIE and live-clock fixtures | No Linux/macOS/mobile Unreal build proven |
| Shared result | Versioned inputs, observations and replays | These fixtures do not prove general JS/C#/C++ numerical equivalence |

Evidence and setup: [Unity](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/unity.de-DE.src.md), [Unity Web](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/unity-web.de-DE.src.md), [Unreal](https://github.com/mamekudz/AIGCF/blob/main/unreal/AIGCF/README.md), [process agents](https://github.com/mamekudz/AIGCF/blob/main/dev/docs/process-agent.de-DE.src.md). These are prior project acceptance records, not new engine runs performed for this README.

## Package quickstart without a game installation

`aigcf` is currently a **private local npm package**, not a public registry release. Use the source checkout or an archive supplied by its maintainer under the included license; do not install an unrelated registry package by name. Node.js 22+ is required for this example.

```sh
# In an AIGCF source checkout:
npm pack --ignore-scripts
# Copy aigcf-0.35.1.tgz into a fresh application directory, then there:
npm init -y
npm install ./aigcf-0.35.1.tgz
```

```javascript
// quickstart.mjs - node quickstart.mjs
import { Challenge, Gate, Contract, PRACTICE } from 'aigcf';
// Small, public fixture shipped in the archive; replace it with your game adapter.
import { Rotation, SPEC, DESCRIPTOR } from './node_modules/aigcf/examples/rotation.mjs';
const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: PRACTICE });
const challenge = new Challenge({ adapter: new Rotation(), gate });
try {
    const { id } = await challenge.dispatch('create', SPEC);
    await challenge.dispatch('step', { id, atTick: 3, inputs: [{ ticks: 1, rotate: 1 }] });
    const replay = await challenge.dispatch('export', { id });
    const check = await challenge.dispatch('verify', { replay });
    console.log(JSON.stringify({ solved: replay.result.solved, ticks: replay.result.ticks, verified: check.valid }));
    // {"solved":true,"ticks":4,"verified":true}
} finally {
    await challenge.close();
}
```

This verifies a replay against the same small adapter, not cross-engine equivalence. To compare implementations, supply their adapters and compare normalized observations/results for the same versioned input sequence. `gulp-mu-js2cs` can generate selected native methods upstream; AIGCF tests the resulting game adapter, rather than consuming compiler source artifacts directly.


<img src="assets/logo.svg" alt="AIGCF logo" width="112" height="112">

**In development.** AIGCF is not yet a complete framework. Since 0.3.0 it includes an executable core migrated from OxydClassics alongside project tools and documentation: step-based sessions, permissions, an operation registry, replay verification, isolated predictions and local practice reports. Version 0.4.0 added local REST, WebSocket and MCP stdio interfaces with a shared proxy bridge. The [shared Python client](dev/docs/python.de-DE.src.md) has been available since 0.5.0. Version 0.6.0 added a [real-time clock and timing measurements](dev/docs/timing.de-DE.src.md) through explicit adapter capabilities. Bolo 1986 is the first complete reference pilot; the current Unity and Unreal fixture scope is listed above. Further extensions are being migrated incrementally.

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

The Bolo pilot uses a local browser worker with start, pause, abort, the **B** shortcut and manual takeover. Game physics and timing remain unchanged. Alongside the rule bot, a [training pilot](dev/docs/bolo-learning.de-DE.src.md) provides verified replays, obstacle and motion observations, stall detection and isolated counterfactual checks for corrective actions. Training, validation and final comparisons use separate games. Setup and observation schema: [Bolo pilot](dev/docs/bolo-pilot.de-DE.src.md).

Internal concepts remain separate from the public export. The `private:prepare` and `private:publish` tasks transfer explicitly approved documents into a verified private repository; see [private concept maintenance](dev/docs/private-concepts.de-DE.src.md).

## Package integration

Since 0.8.0, Bolo and OxydClassics use the local AIGCF package dependency. Shared course evaluation, leaderboards, heatmaps and multiplayer workflows have been migrated into the framework. Adapters and private host configuration remain in the games. Bolo's published GitHub Pages edition offers a local browser rule-based bot with manual takeover. [Installation, package boundaries and acceptance checks](dev/docs/integration.de-DE.src.md).


[Bolo on GitHub Pages](https://mamekudz.github.io/Bolo-Orignal-1986/) offers the rule bot and the experimental `counterfactual-classifier-001` model. Both run locally on the CPU. The model was trained offline and does not learn during play. On eight fresh test seeds it averages 1,262.5 points, compared with 437.5 for its predecessor and 1,437.5 for the rule bot. Ball rescue remains unreliable; see the training report for details and limitations.

NAS backup uses `MU_NAS_BACKUP` or `target` from `.local/backup.json`. `npx gulp backup:check` previews the incremental backup without writing files; `npx gulp backup:nas` performs it. Additional destination files are retained. Dependencies, `.local`, runtime data and temporary outputs are excluded. The local NAS address does not belong in the public repository.

## µGulp Ready: development tasks

<p align="center"><a href="https://microgulp.dev/en/ready/"><img src="https://microgulp.dev/assets/media/microgulp-ready.png" alt="µGulp Ready" width="110"></a></p>

The designation applies to this repository's development tasks, not to the game or package runtime. `releases` displays the central release history as expandable output using `LogAccordion`. Groups, display names and descriptions support i18x; write tasks share a lock.

Requirements: Node.js 22 or later, Git and `npm ci`; NAS backup additionally requires Windows/Robocopy and `MU_NAS_BACKUP` or `.local/backup.json` with `target`. Without the dashboard: `npx gulp releases`, `npx gulp backup:check`, `npx gulp backup:nas`. The CLI prints the release history as text. Backup is incremental and retains additional destination files; `backup:check` does not write.

Checked on December 16, 2026 with AIGCF 0.14.1, gulp-mu-gulp-api 0.9.0, µGulp Internal 4.2.0 and Node.js 22.19.0 on Windows in the Cursor/Grok Build host and CLI: release output, NAS preview and backup. A missing NAS target is rejected with a configuration hint; project tests cover this failure. No claim about other operating systems or hosts. Maintainer self-declaration under the [µGulp Ready requirements](https://microgulp.dev/en/ready/).

## Local Chrome Native Messaging pilot

Since development version 0.15.0, the local Bolo pilot can run the reference rule bot in a separate Node process. A Manifest V3 extension connects the explicitly enabled game tab through Native Messaging. Browser workers remain available. Start, pause, abort, manual takeover and disconnections were verified locally with an isolated Edge/Chromium profile. The original prototype was also installed and operated through the toolbar in Chrome 143 on Windows. [Setup, architecture and limitations](dev/docs/bolo-native.de-DE.src.md).

## Installable Chrome beta

The **0.2.0** Chrome extension has its own release history. The **0.17.0** Windows x64 service includes its Node runtime and needs no project checkout. Both packages are available from the [GitHub beta downloads](https://github.com/mamekudz/AIGCF/releases/tag/v0.17.0). For now, load the unpacked extension in Chrome developer mode; nothing has been submitted to the Chrome Web Store.

Extract the service ZIP, run `Install.cmd`, and enter the extension ID shown in the popup. Then open [Bolo](https://mamekudz.github.io/Bolo-Orignal-1986/), enable the tab through the extension toolbar, select the local service, and start. Pause, the B shortcut and manual takeover remain available. The native service offers separate rule bot and trained model choices, with no online learning. The existing browser agents remain independently usable.

[Installation and local verification](dev/docs/bolo-native.de-DE.src.md) · [Privacy](dev/docs/chrome-privacy.de-DE.src.md)

Publication sequence: `git:publish`, then `beta:prepare`, followed explicitly by `beta:publish`. The last task checks the source commit, versions and checksums, uploads to a GitHub draft, and publishes the prerelease only after verifying the uploaded hashes. It does not submit anything to the Chrome Web Store.

Since version **0.17.0**, the local service also includes the previously trained Bolo model. With extension **0.2.0**, Bolo offers separate local rule bot and model options. Inference runs on the CPU in the local service, with no online learning. The service packages were verified locally and in Chrome on the public Bolo page.

## Development with AI tools

Binding rules: [AGENTS.md](AGENTS.md). The [provider-independent project memory](docs/ai/README.md) records context, architecture decisions and handover and is maintained with each task.

For a game-independent entry point, `npm run example:rotation` runs the [rotation adapter](examples/rotation.mjs) with replay verification. Adapter budgets and the session specification are described in the [core documentation](dev/docs/migration.de-DE.src.md); proxy timeouts are covered in the [transport documentation](dev/docs/transports.de-DE.src.md).
