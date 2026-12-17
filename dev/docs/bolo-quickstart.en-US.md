# Run a Bolo reference bot with Python

AIGCF development version 0.20.0, not yet published. This local example connects a small Python bot to the real Bolo adapter through the existing REST client. It produces a result, two replays, replay verification reports, and evidence that the game run repeats. You do not need a browser, extension, GPU, Gymnasium, or an Oxyd checkout.

External testers should use the [separate AIGCF/Bolo tester packages](tester-install.en-US.md). Their installer sets up both projects; `node run-bolo.mjs` then starts the same workflow. The setup steps below describe the alternative development checkout. The packages are prepared locally, not yet published.

## What you need

Install Node.js 22.19 or later, npm, and Python 3.10 or later, and use this AIGCF development version. The bot uses only Python's standard library and the included SDK.

Manual setup requires a trusted, complete Bolo development workspace. As checked on December 17, 2026, the public [Bolo game distribution](https://github.com/mamekudz/Bolo-Orignal-1986) does not contain `ai-challenge/engine.mjs`. Cloning that game distribution alone is therefore insufficient. The separate tester package now supplies the fully runnable reference adapter; distribution and its delivery channel must be approved before publication. Game sources and assets are not included in the AIGCF package or downloaded automatically. The respective licenses and rights notices continue to apply.

Use this layout for the existing local package dependency:

```text
workspace/
  AIGCF/                 # This development version
  Bolo/
    ai-challenge/        # engine.mjs, schema.mjs, reference.mjs, pixels.mjs, package.json
    classic1986/         # classic.mjs and view.mjs with their existing dependencies
    bolo-1986/docs/      # stones.mjs and original BOL/SHL resources
```

`AIGCF_BOLO_ROOT` must be the absolute path to `Bolo/ai-challenge`, not the game URL or its `docs` folder. This adapter loads local JavaScript files, so use trusted sources only.

## Set up and run

From the AIGCF project directory:

```sh
npm ci
npm run build
npm install --prefix ../Bolo/ai-challenge
```

The last command installs Bolo's existing `file:../../AIGCF` dependency. Run it during setup; the reference runner does not run it for you. It does not edit game source files. The reference run itself does not change any Bolo files.

On Windows, in PowerShell:

```powershell
$env:AIGCF_BOLO_ROOT = (Resolve-Path ../Bolo/ai-challenge).Path
python --version
npm run example:bolo
```

On macOS or Linux, in a POSIX shell:

```sh
export AIGCF_BOLO_ROOT="$(cd ../Bolo/ai-challenge && pwd)"
python3 --version
npm run example:bolo
```

If Python is installed elsewhere, set `AIGCF_PYTHON` to its executable, for example `$env:AIGCF_PYTHON = 'C:\Python312\python.exe'` in PowerShell. Do not include additional arguments in that variable. The launcher sets the SDK import path for you; no global Python package installation is needed.

The command starts its own service on `127.0.0.1` with a randomly assigned port, performs two separate Python runs, and verifies both replays. It uses level 1, seed 7, and at most 480 decisions of four ticks each. The bot stops earlier if the game ends. Press Ctrl+C to stop early. The launcher terminates its Python process, closes the service, and releases its write lock; it leaves no background service or extension registration.

Running this local command explicitly enables the privileged `research` profile for the bot. Its `tracking-1` rules come from the existing Bolo reference bot and were tuned on this known case. This is public practice, not a blind test, training, or an official competition. Solving this case does not establish general playing ability.

## Read the result

The JSON output contains `directory`, `verified: true`, `reproducible: true`, `stopReason`, and `result`. In the locally tested reference version, the bot solves the case with `solved: true`, 323 ticks, 81 decisions, and 9,073 ms of simulated time. Wall-clock duration and directory names vary. Other game versions may produce different results; use the engine identifier and evidence in the manifest.

Each invocation creates a new `.local/bolo-reference/run-*` directory:

| File | Contents |
| --- | --- |
| `replay.json` | Unmodified AIGCF replay export from the first run |
| `repeat-replay.json` | Replay from a second fresh session with the same profile |
| `result.json` | First result, including separately measured wall-clock duration |
| `verification.json` | Both complete responses from the existing replay verifier |
| `manifest.json` | Framework, protocol, Node, Python and zlib versions, platform, engine identifier, bot hash, profile, stop reason, and artifact SHA-256 hashes |

`verified` means the existing verifier replayed and accepted both recordings against the loaded adapter. `reproducible` compares the two replays while excluding only the wall-clock fields `elapsedMs` and `log[].atMs`; inputs, observation hashes, results, and the final-state hash must match. The saved files remain original replays, not modified normalized copies. This does not promise byte-identical files or cross-platform determinism.

Result metrics include solved attempts, ticks, inputs, observations, and losses as defined by the adapter. They are not a separate Bolo points score. These AIGCF replays are not the native browser format `bolo-classic-1986/1`, so you cannot simply load them into the browser replay viewer. They are not complete training datasets either.

## Verify a saved replay again

Replace `run-ABC123` with the directory printed by your run:

```sh
npm run example:bolo -- --verify .local/bolo-reference/run-ABC123/replay.json
```

This starts only its own verification service, not another bot game. Success produces `verification.valid: true`; failures return a nonzero exit code. Use the same game/adapter version and a compatible runtime. The tool does not repair recordings or automatically retry failed game actions.

For a bounded test that is not expected to solve the level:

```sh
npm run example:bolo -- --steps 2
```

This produces eight ticks and `stopReason: "step_limit"`. A valid replay does not mean the task was solved. To experiment with your own bot, start by reading `Action` in [bot.py](../pilots/bolo-reference/bot.py); REST calls continue to use the common SDK. The script's `--url` option supports your own explicitly started compatible REST service; the quickstart does not require that manual setup.

## Troubleshooting and test coverage

- Missing `AIGCF_BOLO_ROOT`: check the absolute adapter path and complete directory layout above.
- `Cannot find package 'aigcf'`: check Bolo's package installation and sibling directory layout. Installing the Python SDK cannot supply missing game resources.
- Missing Python: set `AIGCF_PYTHON`. Each Python process has a 120-second overall timeout and each REST call a 30-second timeout.
- `rate_limit`: avoid additional request floods. The bot waits 75 ms per decision to limit observations; this does not change simulation time.
- `incompatible_replay` or failed verification: compare the original recording, engine identifier, and runtime with the manifest. Do not edit recordings to make them pass.
- Write lock held: wait for the other AIGCF write task. Never remove a lock while its process is running.

`npm run test:bolo-reference` checks Python/JavaScript action parity and replay comparison. With `AIGCF_BOLO_ROOT`, it also runs the real game and checks tamper rejection and stopping. Without a game path, only the game integration is explicitly skipped. `npm test` includes these checks. Locally tested on Windows x64, Node 22.19.0, and Python 3.12.10; macOS/Linux and an external first-time installation have not yet been accepted. This example is not the cross-platform agent planned for phase T2.
