# AIGCF for Unreal Engine — grid quickstart

Run the same Python bot used by the Unity example. It starts at `[0,0]`, moves
right four times and down four times, and reaches `[4,4]` in eight steps.
Unreal owns the grid. The local AIGCF host runs Python outside the engine.

## Run the test first

Use the **full AIGCF checkout**, not just the npm package. You need Windows x64,
Unreal Engine 5.8 (tested with 5.8.4), Visual Studio 2022 C++ build tools with
the Windows SDK, Git, Node.js 22 or newer and Python 3.10 or newer.
From the repository root in PowerShell:

```powershell
$env:AIGCF_UNREAL = 'C:\Program Files\Epic Games\UE_5.8'
$env:AIGCF_PYTHON = python -c "import sys; print(sys.executable)"
npm ci
npm run build
npm run test:unreal
```

Point `AIGCF_UNREAL` at the folder **containing** `Engine`. If `python` is not
on PATH, set `AIGCF_PYTHON` to the full path of `python.exe` instead.
Close the sample editor before rebuilding. The first build may take several minutes.

The test builds the plugin, saves the map and Blueprint, then loads them in a
fresh headless editor process. Look for `AIGCF grid acceptance passed` **and**
the final `independent replays passed` message. In
`.local/unreal-grid/Saved/AIGCF/verification.json`, both results should show
`valid: true`, `success: true` and `steps: 8`. To check either file again:

```powershell
npm run replay:unreal -- .local/unreal-grid/Saved/AIGCF/run-1.json
npm run replay:unreal -- .local/unreal-grid/Saved/AIGCF/run-2.json
```

These are local diagnostic journals, not official challenge replays.

## See the sample

Run `npm run example:unreal` to launch the editor in game mode. Watch the cyan
agent move onto the green target. Close the window to stop the host. The
one-time ticket is passed to the child process, never saved in the map. The
sample connects after the game loop is running.

`npm run test:unreal-visual` checks that rendered editor run: two episodes, a
saved image and independently verified journals. `npm run unreal:build-player`
creates the standalone Windows game in `.local/unreal-player`.
`npm run test:unreal-player` builds it and repeats the visible check. The
packaged journal records platform `Windows`; the editor journal records
`WindowsEditor`.

To inspect the Blueprint, open `.local/unreal-grid/AIGCFGrid.uproject` and
choose **Content → AIGCF → BP_Grid → RequestBotStep**. The graph calls `Step`
on `Session`. Opening the editor directly does not start Python or issue a ticket.
`npm run unreal:build` regenerates the sample without running a bot. Treat this
project as disposable: the tools replace its plugin copy, map and Blueprint.

## Use the plugin in your own C++ project

1. Copy `unreal/AIGCF` to `<project>/Plugins/AIGCF` with its `Data` and license
   files. Enable AIGCF, rebuild the editor target and add `AIGCF` to your module
   dependencies if calling it from C++.
2. Add **AIGCF Grid Component** to one actor. Call **Get Session** to access
   that GameInstance's subsystem. Bind **On Changed**, then call **Connect**
   with a fresh local URL and ticket from the shared host (`npm run example:unity-host`
   in the AIGCF checkout). Supply them at runtime, never as asset defaults.
3. Wait for **Is Ready**. Call **Step** once, then wait for the next ready
   state before requesting another action. Check **Is Done**, **Get Position**
   and **Get Steps**. **Export Replay** returns JSON; save it before **Reset
   Episode**. Wait for the reset acknowledgment, or call **Disconnect** to stop.

This pilot supports the local, seedless `grid-navigation/1` step profile only.
If a test fails, check `.local/unreal-generate.log` and `.local/unreal-engine.log`.
The headless test does not certify rendering. The visible editor and packaged
Windows checks include multi-window PIE under one process. They do not certify live mode or other
platforms.
See the [German integration guide](../../dev/docs/unreal.de-DE.src.md).
