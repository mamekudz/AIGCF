# Independent first-installation checklist

Revision 1, December 17, 2026. **Prepared, not sent; no external acceptance recorded.** Use this checklist with the [installation guide](tester-install.en-US.md) and copy the [feedback form](tester-feedback.en-US.md) before starting.

## Scope and fixed test set

The goal is to find out whether someone outside the development workflow can install the supplied packages, run the Python Bolo bot, and understand and verify its result using the written instructions alone. The tester must not have prepared this package or previously installed this reference example. Record prior AIGCF/Bolo experience; an automated clean installation by the maintainer is not an independent test.

The first planned acceptance target is **Windows x64**, with Node.js 22.19 or later, npm, and Python 3.10 or later on PATH. The local baseline used Node 22.19.0 and Python 3.12.10. Record actual versions. macOS/Linux attempts are exploratory and must be reported separately; they do not establish Windows acceptance or general platform support. No browser, extension, GPU, Git checkout, Oxyd installation, or global Python package is needed. Internet access for the locked npm dependencies is required.

This revision targets only AIGCF **0.20.0**, `release.json` set ID **730f77a6901e4ee0**:

| File | Expected SHA-256 |
| --- | --- |
| `release.json` | `551cf0758182c5629d3203e18cab4bda94b0f970577f8cebbeefa3287c6e2d0e` |
| `install.py` | `2f03c05edb8749d4ca4f04312e6bcc25580d31247d78173df93b0397a57a7e61` |

The Bolo archive is `bolo-adapter-f2c0bef93f36525f.zip`. Obtain the complete six-file set described in the installation guide, including `aigcf-0.20.0.zip`. These are prepared artifacts, not public download links. Confirm the two hashes through the agreed trusted channel before executing the installer. Hashes in a document do not authenticate that document. If the set changes, the maintainer must revise this checklist and recheck its baseline; do not combine versions.

## Maintainer preparation before a future handoff

- [ ] Confirm the exact set above, its unchanged six files, license notices, and the previous local installation evidence.
- [ ] Include this checklist, the feedback form, and the installation guide as separate companion documents readable before extraction. Do not edit the frozen archives or their manifest. These companion documents were added after that set was built.
- [ ] Select an independent tester and agree on a delivery/return channel only when contact and transfer are authorized. Do not create a public issue or send anything as part of this preparation.
- [ ] Assign a non-identifying attempt ID. Leave identity and contact information out of public project notes. Name a person responsible for reviewing the report and recording unresolved blockers in the roadmap.
- [ ] Explain that the first attempt should use the written instructions. Record help if requested; do not silently repair the environment. No fixed completion-time target or success quota applies.

## Tester checklist and acceptance criteria

For each ID record **PASS**, **FAIL**, **BLOCKED**, or **NOT RUN**, plus evidence in the feedback form. PASS requires observing the stated result; a checked box alone is insufficient. BLOCKED means a prerequisite prevented the check; FAIL means the check ran and contradicted its expected result. Stop dependent checks after a failure or blocker and retain the first-attempt report.

| ID | Action | PASS criterion and evidence |
| --- | --- | --- |
| A1 | Record OS, architecture, shell, Python/Node/npm versions and previous experience. Choose a new writable target outside any development checkout, preferably with a space in its name. | Requirements are met; the target did not exist. No developer's game checkout or private configuration is used. Record whether the npm cache was already populated; do not clear a personal cache for this test. |
| A2 | Compare `release.json` and `install.py` hashes, then run `python install.py verify release.json` from the download folder. | Both trusted hashes match, the set ID matches, command exits 0 and prints `verified: true`, `aigcf: "0.20.0"`. Stop without executing the installer if provenance or hashes cannot be confirmed. |
| A3 | Follow the installation guide to install into the new target. | Exit 0, printed `status: "ready"` and `installation.json` also says `ready`. Separate `AIGCF/` and `Bolo/` folders and `run-bolo.mjs` exist. No source edits, missing-resource downloads, administrator elevation, or manual package-link repairs were needed. Keep `install.log`. |
| A4 | Run `node "<target>/run-bolo.mjs"` with the default arguments. One invocation already performs two fresh games. | Exit 0; `verified: true`, `reproducible: true`, `stopReason: "won"`, and `result.solved: true`. Record the entire result summary and the printed run directory. |
| A5 | Open the printed run directory and inspect the files below. | All five evidence files exist. `verification.json` has `first.valid: true` and `repeat.valid: true`; `manifest.json` has AIGCF 0.20.0, `verified: true`, `reproducible: true`, `stopReason: "won"`, the runtime and engine identifiers, and artifact hashes. Record metrics and any difference from the local baseline. |
| A6 | Run `node "<target>/run-bolo.mjs" --verify "<run-directory>/replay.json"` using your actual paths. | Exit 0 and `verification.valid: true`. Keep the verification console output. This checks the saved recording without running another bot game. |
| A7 | Repeat the same installation command with the already installed target. This is an intentional negative check. | Nonzero exit and message containing `new target directory`; the existing `installation.json` still says `ready`, and the A5 evidence is still present. No reinstall, overwrite, or cleanup is offered. Do not delete the target to make this check pass. |
| A8 | Complete the understanding questions in the feedback form, record all assistance and ambiguities, and review the evidence for private information. | The tester can locate the result and replay, explain verification versus reproducibility, and identify the known-case limitation using the supplied guide. A report covers A1â€“A7, actual results and help received. The maintainer reviews these answers, rather than assuming success from exit codes. |

Replace `<target>` and `<run-directory>` before running commands; keep the quotation marks for paths containing spaces. In PowerShell, inspect `$LASTEXITCODE` immediately after each command; in a POSIX shell use `echo $?`. Do not run commands concurrently or move the installed directory, because its npm links refer to that location.

This reference test runs in the terminal; no visible game window is expected.

Required files from the run directory: `result.json`, `replay.json`, `repeat-replay.json`, `verification.json`, `manifest.json`. The local known-case baseline is 323 ticks, 81 decisions, 9073 ms of simulation, and no losses. Record any deviation for review; do not change the bot or recording to match it. Wall-clock time, directory names, and raw replay bytes may differ. `reproducible: true` compares two runs on this environment while excluding only wall-time fields; it does not prove cross-platform determinism. A different game metric remains an open discrepancy, even if replay verification passes.

## Overall decision and retry rules

- **Accepted independent first installation:** A1â€“A8 PASS, no extra instructions, workaround, or maintainer intervention required, and no unexplained baseline discrepancy. The maintainer records the decision with set ID, platform, report ID, and evidence. This accepts only this package/environment and written path; it does not complete the entire community phase.
- **Technically working, assistance required:** A2â€“A7 pass, but instructions or help were needed beyond the supplied material. Preserve the technical success and log the documentation barrier; independent acceptance remains open.
- **Not accepted:** any FAIL, BLOCKED, NOT RUN, missing evidence, or unresolved discrepancy. State the reason. Missing prerequisites are not automatically a software defect, but do not count as a successful installation.

On an unexpected error, save the command, exit code, and message. Do not edit recordings, bypass hash checks, delete locks, elevate privileges, or repeatedly reinstall over the same target. If setup failed, keep its log and choose a new target for an agreed retry after the cause is understood. Record the original attempt and each retry separately, including assistance and changes. After an instruction fix, the same tester's successful retry is useful evidence but does not restore an unassisted first encounter; plan a fresh independent attempt.

## Evidence and feedback handling

For the first review, prepare the filled feedback form and short sanitized console excerpts. Keep original evidence locally. Logs and manifests can include user names, absolute paths or machine details; remove personal details from copies, mark redactions, and leave the original replays unchanged. Do not attach whole working directories, npm caches, credentials, private URLs, or game archives. Supply the five original run files only through the later agreed private channel if needed for diagnosis; redacted copies cannot serve as original hash evidence.

No automatic telemetry or submission is part of this checklist. Feedback does not grant permission to publish names, quotes, logs, or projects. Today the documents are preparation only; no tester has been contacted and no external pass is claimed.
