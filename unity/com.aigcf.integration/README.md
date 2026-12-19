# AIGCF Unity integration

Local development package for Unity 2022.3. See `LICENSE.md` before use.

Install this directory's `package.json` using **Window → Package Manager → + → Add package from disk**. Import **Grid reference** from the package's Samples section and open `Grid.unity`. Alternatively, **AIGCF → Create grid reference scene** creates the scene in `Assets/AIGCF`.

The native C# client connects to the existing AIGCF loopback host; it never starts Python itself. In the AIGCF development checkout, run `npm ci`, `npm run build`, set `AIGCF_PYTHON` to an absolute Python 3.10+ executable, then run `npm run example:unity-host`. Start Play Mode, paste the displayed URL and one-time ticket, and press **Connect**, then **Run to result**. Press Enter in the host terminal if the ticket has expired (60 seconds). Tickets must not be stored in scene assets. Disconnect or stop Play Mode to revoke the connection. Stop the host with Ctrl+C to stop all of its agents.

Expected result: `success=true`, `steps=8`, position `[4,4]`. **Verify action replay** must reproduce this result. **Reset episode** returns to `[0,0]`; the same unmodified Python bot solves it again. Left/right change x; up/down change y. No physics or frame-rate timing affects the grid. The action journal is a diagnostic grid replay, not an old Challenge 0.2.0 replay.

The sample uses `aigcf-game/1`, `grid-navigation/1`, `aigcf-browser/1` for the local socket, and the same host-side `aigcf-process/1` Python bot as the browser reference. The native Origin header identifies the configured local client; the single-use ticket grants access. It does not authenticate a browser or executable identity. No credentials enter URLs or serialized Inspector fields.

To run engine tests from the checkout, set `AIGCF_UNITY` to the absolute Unity Editor executable and run `npm run test:unity`. This creates a dedicated `.local/unity-grid` project, imports this package, and runs Edit Mode and Play Mode tests with a real Python process. XML reports are written under `.local/`. Running the Unity Test Runner manually without the host fixtures skips the integration cases. Shared JSON fixtures are generated from `examples/grid.mjs`; do not edit their package copies.

Scope: seedless host-controlled steps, optional engine-clock live mode, exact expected profile matching, reset, result, action replay and stop. No general C# profile negotiator, remote endpoint or old Challenge session facade. Native builds use `ClientWebSocket`; the new WebGL binding uses the browser WebSocket through a jslib bridge. Its separate acceptance status is recorded below. Windows Editor 2022.3.13f1, a Windows x64 Mono/DX11 player and a Windows x64 IL2CPP player have passed acceptance. Other editor versions, operating systems and externally hosted HTTPS require separate acceptance. Local HTTP and local HTTPS WebGL acceptance is documented below.

## Standalone Windows quick start

1. In the AIGCF checkout, set `AIGCF_UNITY` to the absolute Unity 2022.3.13f1 Editor executable (Windows build support installed). Run `npm run unity:build-player`. Close any Editor using `.local/unity-grid` first. The builder only uses its marked local test project.
2. Start `npm run example:unity-host` with `AIGCF_PYTHON` configured as above. Leave this terminal running.
3. Launch `.local/unity-player/AIGCF-Grid.exe`. Keep the entire output folder together, including `AIGCF-Grid_Data`, `UnityPlayer.dll` and `MonoBleedingEdge`. Unity Editor does not need to be running.
4. Paste the host URL and a fresh ticket, then **Connect**. **Step** moves to `[1,0]`; **Run to result** finishes at `[4,4]` after eight total actions. **Verify action replay** must show success and eight steps.
5. Press **Save verified replay** before resetting or disconnecting. By default JSON files go to `%USERPROFILE%/AppData/LocalLow/AIGCF/AIGCF Grid Reference/grid-replays`. To choose an evidence directory, set `AIGCF_UNITY_EVIDENCE` to an absolute path before launching the player or Editor.
6. Independently check the saved file from the checkout: `node dev/tools/unity-replay.mjs C:/path/to/grid-replay.json`. Expect `valid: true`, `success: true`, `steps: 8`. This checks consistency against the JavaScript grid reference, not authorship.
7. **Reset episode** must return to `[0,0]`; repeat the run and save a second replay. **Disconnect / Stop** prevents further movement and disables action controls. Close the player and stop the host with Ctrl+C.

Acceptance evidence: two graphical Editor runs and two standalone runs produced identical eight-action solutions and passed independent replay checks. Replay files contain profile, actions, result and engine/platform metadata, never the ticket or endpoint. This is a local unsigned test build; no installer or distribution release is implied.

## Native Windows IL2CPP player (0.32.0)

Install Windows Build Support (IL2CPP) for the same Editor. From the AIGCF checkout, with `AIGCF_UNITY` and `AIGCF_PYTHON` set, run `npm run test:unity-player-il2cpp`. This builds `.local/unity-player-il2cpp` (`GameAssembly.dll`, no `MonoBleedingEdge`), connects with a one-time ticket, runs two episodes and writes independently verified journals under `.local/unity-evidence/il2cpp-player`. The Mono player path remains separate. Automated acceptance uses `AIGCF_UNITY_AUTOEXIT` with the same URL/ticket/evidence pattern as Unreal.

## Unity Web bridge (0.26.0, local development)

Install matching WebGL Build Support for Unity 2022.3.13f1. From the AIGCF checkout, with `AIGCF_UNITY` and `AIGCF_PYTHON` configured, run `npm run unity:build-web`, then `npm run example:unity-web`. Close the Editor using the marked `.local/unity-grid` project first. Open the printed local page; after Unity loads, paste a fresh one-time ticket. Press Enter in the terminal for a new ticket if needed.

Use **Connect**, **Step**, **Run to result**, **Reset episode** and **Download verified replay**. The unchanged Python bot must reach `[4,4]` in eight actions. Download before resetting or disconnecting. Run `node dev/tools/unity-replay.mjs C:/path/to/aigcf-grid-replay.json` to reconstruct the downloaded `WebGLPlayer` journal with the independent JavaScript reference. Repeat the run and compare actions. **Disconnect / Stop** or closing the page stops the connection; Ctrl+C stops the local host.

The browser supplies its real Origin; the host binds a single-use ticket to this exact local page and the registered bot. No executable selection, stored credentials or ticket-bearing URLs. Browser timers handle connection deadlines without native timer threads. This first setup serves only a local HTTP page and an explicit set of build files. A LAN HTTPS page origin with loopback WSS is a separate local acceptance. Playwright Firefox acceptance is available through `npm run test:unity-web-firefox`, `npm run test:unity-web-firefox-https` and `npm run test:unity-web-firefox-https-foreign` after installing Playwright Firefox in the reference project. Public certificates, remote hosting, Safari, mobile browsers and other operating systems require separate acceptance. Build artifacts remain local and are not part of the npm package or public export.

For actual WASM acceptance, run `npm run test:unity-web` after a successful WebGL build, with `AIGCF_REFERENCE_ROOT` pointing to the existing Playwright helper. This is separate from portable bridge tests and native Unity tests. Current build/acceptance results and any environment blockers are recorded in the AIGCF handover and the German Unity Web documentation.

Verified locally: Unity 2022.3.13f1 WebGL/IL2CPP in Edge 159 on Windows over local HTTP. Two real browser runs each reach the goal in eight identical Python actions, reset correctly, and download independently verified replays. Wrong Origin, invalid/reused tickets and revocation are rejected. The canvas marks the agent with **A**; use the HTML control bar above it. Local HTTPS/WSS loopback acceptance is available through the AIGCF checkout (`npm run test:unity-web-https`). From 0.34.0, `npm run test:unity-web-https-foreign` serves the same build on a private LAN HTTPS origin and keeps coupling on loopback WSS. This does not certify a public CA, a CDN or other browsers/platforms.
