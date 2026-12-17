# Install the separate tester packages

Development version 0.20.0, prepared locally and not yet published. This installation supplies the complete Bolo adapter needed for the Python reference run separately from AIGCF. Testers do not need a Bolo development checkout, Oxyd, Git, a browser, or an extension. This is not a general agent installer or the full Bolo development/operator portal package.

## Obtain the matching files

The project maintainer prepares a matching set and supplies it through an agreed channel only after explicit release approval. There is currently no new public download address. Do not invent a URL or substitute the public Bolo game distribution: it lacks the required challenge adapter.

Obtain all of these files from the same set and put them in one download folder:

- `aigcf-0.20.0.zip`: approved AIGCF files only, including the Python SDK, bot, tools, documentation, and npm lockfile.
- `bolo-adapter-<identifier>.zip`: separate Bolo sources for the adapter, bridge, image output, schema, original physics, required renderer sections, and six original resources, with unchanged license and rights notices.
- `install.py`: Python installer and verifier.
- `release.json`: exact file inventories, package sizes and SHA-256 hashes, AIGCF version, Bolo source hashes, and the installer SHA-256.
- `SHA256SUMS.txt` and `START-HERE.en-US.md`.

`release.json` defines the matching set. Do not mix archives from different sets. The Bolo identifier is a content fingerprint including the generated package link metadata, not an invented game release number. No game sources or assets are included in the AIGCF ZIP or npm package. Existing licenses remain unchanged; preparation does not grant general redistribution rights.

Compare the SHA-256 hashes of `release.json` and `install.py` with the values confirmed by the maintainer through the agreed trusted channel **before** running `install.py`. `SHA256SUMS.txt` helps check the files, but is not a substitute for trusted provenance or a signature. There is no automatic download or tracker.

## Requirements

Python 3.10 or later, Node.js 22.19 or later, and npm must be available on PATH. No global npm/Python packages or administrator privileges are required. During setup, `npm ci` needs access to the package sources pinned in AIGCF's lockfile; this is not a fully offline installer. Bolo comes from the separately supplied ZIP, not npm or developer machine paths.

## Verify, install, and run

On Windows, run these commands in PowerShell from the download folder:

```powershell
Get-FileHash release.json -Algorithm SHA256
Get-FileHash install.py -Algorithm SHA256
python --version
node --version
npm --version
python install.py verify release.json
python install.py install release.json C:\AIGCF-Test
node C:\AIGCF-Test\run-bolo.mjs
```

On macOS/Linux, in a POSIX shell:

```sh
shasum -a 256 release.json install.py
python3 --version
node --version
npm --version
python3 install.py verify release.json
python3 install.py install release.json "$HOME/AIGCF-Test"
node "$HOME/AIGCF-Test/run-bolo.mjs"
```

On Linux, `sha256sum` can replace `shasum -a 256`. The macOS/Linux commands are intended usage; actual platform acceptance is listed below. The destination must be new. Existing directories are never overwritten; use a new directory for a new version. Quote paths containing spaces.

The installer checks archive hashes, complete inventories, file SHA-256 hashes, and safe paths. It rejects traversal, symbolic links, entries belonging to the other product, and names that collide on Windows. Only then does it extract separately into `AIGCF/` and `Bolo/`. `npm ci --ignore-scripts` installs AIGCF from its lockfile; `npm ci --offline --ignore-scripts` gives Bolo only the local link to that exact AIGCF installation. No npm package installation scripts are executed. Verification does not start a game.

On success, `installation.json` records `ready`; details are in `install.log`. Do not move the installed directory afterward because npm creates local links. On failure, diagnostics and possible partial files remain; `failed` is not a successful installation. Fix the cause and choose a new target directory. The installer does not automatically delete existing or unrelated data.

`run-bolo.mjs` sets the supplied Bolo adapter path automatically. To use a different Python interpreter, set `AIGCF_PYTHON` to its executable. The run retains the existing timeouts, local write lock, two fresh sessions, and replay verification. Press Ctrl+C to stop. Results are saved under `AIGCF/.local/bolo-reference/run-*`. In the tested known case: 323 ticks, 81 decisions, `verified:true`, `reproducible:true`, and `solved:true`. This is privileged practice, not a general quality guarantee.

Verify a saved replay again, replacing the path with the one printed by your run:

```sh
node /path/to/AIGCF-Test/run-bolo.mjs --verify /path/to/AIGCF-Test/AIGCF/.local/bolo-reference/run-ABC123/replay.json
```

For detailed result and replay explanations, open `AIGCF/dev/docs/bolo-quickstart.en-US.md` in the installed package. Valid replays are neither complete training datasets nor the native browser replay format.

## Maintainer preparation

From the AIGCF development checkout with the complete local Bolo workspace:

```powershell
$env:AIGCF_BOLO_ROOT = 'C:\Projects\Bolo\ai-challenge'
$env:AIGCF_TESTER_OUTPUT = 'C:\Projects\AIGCF-Tester-Kits'
npm ci
npm run tester:prepare
```

The source is the explicit list `dev/tester-bolo-files.json`, not a recursive copy of the game project. Only Bolo's packaged lockfile is generated for the supplied AIGCF version; original game sources and their lockfile remain unchanged. AIGCF comes from `dev/public-files.json`. Archives, installer, manifest, and instructions are created together in a new content-identified subdirectory of the explicit output directory. That directory must be outside both source projects; originals are not overwritten. The existing AIGCF write lock protects preparation.

ZIP entries are sorted and stored uncompressed with fixed timestamps and permissions. Identical source bytes produce identical archive bytes; local machine paths and build timestamps are not part of the manifest. Use two different output directories to compare hashes. After source changes, build and install a new set; never replace individual files in an accepted set.

Acceptance: set `$env:AIGCF_TESTER_SET = '<absolute path to release.json>'` and run `npm run test:tester`. This installs outside the source projects with an empty npm cache and a path containing spaces, rejects a second installation into the same directory, runs Bolo twice, and re-verifies a replay. Without `AIGCF_TESTER_SET`, full installation acceptance is explicitly skipped; archive and boundary checks still run. This does not automatically test a human tester's first experience.

## Release status and limits

`tester:prepare` does not transfer files, contact anyone, install a store extension, or publish anything. Before later distribution, approve the exact package set, rights notices, test results, and delivery channel. Package names and download addresses are not presented as already published.

Locally tested: Windows x64, Node 22.19.0, Python 3.12.10. macOS/Linux, installation without npm network access, and first-time installation by an independent external tester remain open. The existing Native Beta and future cross-platform agent packages are separate products.
