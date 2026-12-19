using System;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace Aigcf {
    // All world mutations resume on Unity's synchronization context.
    public sealed class GridDemo : MonoBehaviour {
        public TextAsset Profile;
        [Range(0.05f, 2f)] public float StepDelaySeconds = 0.25f;
        public GridWorld World { get; } = new GridWorld();
        public string Status { get; private set; } = "Disconnected";
        public readonly List<JObject> Actions = new List<JObject>();
        private CouplingConnection connection;
        private string url = "";
        private string ticket = "";
        private int generation;
        private bool working;
        private bool running;
        private int mainThread;
        private Vector2 scroll;
        private GUISkin skin;

        private void Awake() {
            mainThread = Thread.CurrentThread.ManagedThreadId;
#if UNITY_WEBGL && !UNITY_EDITOR
            WebGLInput.captureAllKeyboardInput = false;
#endif
        }
#if UNITY_STANDALONE && !UNITY_EDITOR
        // Unreal-style local acceptance: host sets URL/ticket/evidence and AUTOEXIT=1.
        private async void Start() {
            if (Environment.GetEnvironmentVariable("AIGCF_UNITY_AUTOEXIT") != "1") return;
            var autoUrl = Environment.GetEnvironmentVariable("AIGCF_UNITY_URL");
            var autoTicket = Environment.GetEnvironmentVariable("AIGCF_UNITY_TICKET");
            var evidence = Environment.GetEnvironmentVariable("AIGCF_UNITY_EVIDENCE");
            var runsText = Environment.GetEnvironmentVariable("AIGCF_UNITY_RUNS");
            var mode = Environment.GetEnvironmentVariable("AIGCF_UNITY_MODE") ?? "steps";
            var runs = runsText == "2" ? 2 : 1;
            try {
                if (string.IsNullOrEmpty(autoUrl) || string.IsNullOrEmpty(autoTicket)) throw new InvalidOperationException("auto_credentials_required");
                if (string.IsNullOrEmpty(evidence) || !Path.IsPathRooted(evidence)) throw new InvalidOperationException("absolute_evidence_directory_required");
                Directory.CreateDirectory(evidence);
                StepDelaySeconds = 0.05f;
                await Task.Delay(500);
                await Connect(autoUrl, autoTicket);
                if (connection.Mode != mode) throw new InvalidOperationException("unexpected_mode");
                for (var run = 1; run <= runs; run++) {
                    if (run > 1) await ResetEpisode();
                    if (mode == "live") await RunLiveEpisode();
                    else await RunEpisode();
                    var replay = DiagnosticReplay();
                    if (replay.ToString(Formatting.None).Contains(autoTicket)) throw new InvalidOperationException("ticket_leaked_into_replay");
                    var file = Path.Combine(evidence, "run-" + run + ".json");
                    File.WriteAllText(file, replay.ToString(Formatting.Indented) + "\n", new System.Text.UTF8Encoding(false));
                }
                var report = new JObject {
                    ["runs"] = runs, ["steps"] = World.Result()["steps"], ["success"] = World.Result()["success"],
                    ["x"] = World.X, ["y"] = World.Y, ["platform"] = Application.platform.ToString(),
                    ["mode"] = connection.Mode, ["timeAuthority"] = connection.TimeAuthority,
#if ENABLE_IL2CPP
                    ["scriptingBackend"] = "IL2CPP",
#else
                    ["scriptingBackend"] = "Mono",
#endif
                };
                File.WriteAllText(Path.Combine(evidence, "acceptance.json"), report.ToString(Formatting.Indented) + "\n", new System.Text.UTF8Encoding(false));
            } catch (Exception error) {
                try {
                    if (!string.IsNullOrEmpty(evidence) && Path.IsPathRooted(evidence)) {
                        Directory.CreateDirectory(evidence);
                        File.WriteAllText(Path.Combine(evidence, "failure.json"),
                            new JObject { ["error"] = error.GetType().Name, ["message"] = error.Message }.ToString(Formatting.Indented) + "\n",
                            new System.Text.UTF8Encoding(false));
                    }
                } catch { /* keep quitting */ }
            } finally { Application.Quit(); }
        }
#endif
        private void _MainThread() {
            if (Thread.CurrentThread.ManagedThreadId != mainThread) throw new InvalidOperationException("unity_main_thread_required");
        }

        public async Task Connect(string _url, string _ticket, int _timeoutMs = 5000) {
            _MainThread();
            Disconnect();
            var current = generation;
            var client = connection = new CouplingConnection(JObject.Parse(Profile.text), _timeoutMs);
            try {
                await client.Open(_url, _ticket);
                _MainThread();
                if (current != generation) throw new OperationCanceledException();
                World.Reset(); Actions.Clear(); Status = "Connected (" + client.Mode + ")";
            } catch { if (current == generation) Disconnect(); throw; }
        }
        public async Task Step() {
            _MainThread();
            if (working || World.Done || connection == null) throw new InvalidOperationException("step_unavailable");
            working = true;
            var current = generation;
            try {
                var action = await connection.Request(World.Observe(), World.Tick);
                _MainThread();
                if (current != generation || !isActiveAndEnabled) throw new OperationCanceledException();
                World.Apply(action); Actions.Add((JObject)action.DeepClone());
                Status = World.Result().ToString(Formatting.None);
            } finally { working = false; }
        }
        public async Task ResetEpisode() {
            _MainThread();
            if (working || connection == null) throw new InvalidOperationException("reset_unavailable");
            working = true;
            var current = generation;
            try {
                await connection.Reset();
                _MainThread();
                if (current != generation || !isActiveAndEnabled) throw new OperationCanceledException();
                World.Reset(); Actions.Clear(); Status = "Episode reset";
            } finally { working = false; }
        }
        public JObject ReplayResult() {
            _MainThread();
            var replay = new GridWorld();
            foreach (var action in Actions) replay.Apply(action);
            if (!JToken.DeepEquals(replay.Observe(), World.Observe()) || !JToken.DeepEquals(replay.Result(), World.Result()))
                throw new InvalidOperationException("replay_mismatch");
            return replay.Result();
        }
        public JObject DiagnosticReplay() {
            _MainThread();
            return new JObject {
                ["format"] = "aigcf-grid-diagnostic/1", ["profile"] = JObject.Parse(Profile.text),
                ["unity"] = Application.unityVersion, ["platform"] = Application.platform.ToString(),
                ["mode"] = connection != null ? connection.Mode : null,
                ["timeAuthority"] = connection != null ? connection.TimeAuthority : null,
#if ENABLE_IL2CPP
                ["scriptingBackend"] = "IL2CPP",
#else
                ["scriptingBackend"] = "Mono",
#endif
                ["actions"] = new JArray(Actions), ["observation"] = World.Observe(),
                ["result"] = World.Result(), ["verifiedResult"] = ReplayResult()
            };
        }
        public string SaveReplay() {
            _MainThread();
            var replay = DiagnosticReplay();
#if UNITY_WEBGL && !UNITY_EDITOR
            AigcfReplayDownload(replay.ToString(Formatting.None));
            Status = "Downloaded verified replay";
            return "aigcf-grid-replay.json";
#else
            var directory = Environment.GetEnvironmentVariable("AIGCF_UNITY_EVIDENCE");
            if (string.IsNullOrEmpty(directory)) directory = Path.Combine(Application.persistentDataPath, "grid-replays");
            if (!Path.IsPathRooted(directory)) throw new InvalidOperationException("absolute_evidence_directory_required");
            Directory.CreateDirectory(directory);
            var file = Path.Combine(directory, "grid-" + DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff") + "-" + Guid.NewGuid().ToString("N").Substring(0, 8) + ".json");
            using (var stream = new FileStream(file, FileMode.CreateNew, FileAccess.Write))
            using (var writer = new StreamWriter(stream, new System.Text.UTF8Encoding(false))) writer.Write(replay.ToString(Formatting.Indented) + "\n");
            Status = "Saved verified replay: " + Path.GetFileName(file);
            return file;
#endif
        }
        public async Task RunEpisode() {
            _MainThread();
            if (running) throw new InvalidOperationException("run_in_progress");
            running = true;
            var current = generation;
            try {
                while (current == generation && !World.Done) {
                    await Step();
#if UNITY_WEBGL && !UNITY_EDITOR
                    var until = Time.realtimeSinceStartup + StepDelaySeconds;
                    while (current == generation && Time.realtimeSinceStartup < until) await Task.Yield();
#else
                    await Task.Delay(TimeSpan.FromSeconds(StepDelaySeconds));
#endif
                }
            } finally { running = false; }
        }
        // Engine clock: wait briefly for a fresh action, otherwise apply neutral stay.
        public async Task RunLiveEpisode(int _deadlineMs = 100) {
            _MainThread();
            if (running || connection == null || connection.Mode != "live") throw new InvalidOperationException("live_unavailable");
            running = true;
            var current = generation;
            var neutral = new JObject { ["move"] = "stay" };
            try {
                while (current == generation && !World.Done && isActiveAndEnabled) {
                    working = true;
                    var tick = World.Tick;
                    var observation = World.Observe();
                    var request = connection.Request(observation, tick);
                    var finished = await Task.WhenAny(request, Task.Delay(_deadlineMs));
                    _MainThread();
                    if (current != generation || !isActiveAndEnabled) throw new OperationCanceledException();
                    JObject action = null;
                    if (finished == request && request.Status == TaskStatus.RanToCompletion) {
                        action = await request;
                        if (World.Tick == tick) {
                            World.Apply(action); Actions.Add((JObject)action.DeepClone());
                        }
                    } else {
                        if (World.Tick == tick) {
                            World.Apply(neutral); Actions.Add((JObject)neutral.DeepClone());
                        }
                        try { await request; } catch { if (current == generation) throw; }
                    }
                    working = false;
                    Status = World.Result().ToString(Formatting.None);
                    await Task.Yield();
                }
            } finally { working = false; running = false; }
        }
        public void Disconnect() { _MainThread(); generation++; connection?.Dispose(); connection = null; Status = "Disconnected"; ticket = ""; }
        private void OnDisable() { Disconnect(); }
        private void OnDestroy() { if (skin != null) Destroy(skin); }
        private async void _Run(Func<Task> _operation) {
            var current = generation;
            try { var task = _operation(); current = generation; await task; }
            catch (Exception error) { if (current == generation) { Disconnect(); Status = error.GetType().Name; } }
        }
#if UNITY_WEBGL && !UNITY_EDITOR
        [System.Runtime.InteropServices.DllImport("__Internal")] private static extern void AigcfGridState(string _json);
        [System.Runtime.InteropServices.DllImport("__Internal")] private static extern void AigcfReplayDownload(string _json);
        private string reportedState;
        private void Update() {
            var state = new JObject { ["status"] = Status, ["ready"] = connection != null && connection.Ready,
                ["busy"] = working || running, ["observation"] = World.Observe(), ["result"] = World.Result() }.ToString(Formatting.None);
            if (state != reportedState) { reportedState = state; AigcfGridState(state); }
        }
        [UnityEngine.Scripting.Preserve] public void BrowserConnect(string _json) {
            try {
                var credentials = JObject.Parse(_json);
                _Run(() => Connect((string)credentials["url"], (string)credentials["ticket"]));
            } catch { Disconnect(); Status = "Invalid connection settings"; }
        }
        [UnityEngine.Scripting.Preserve] public void BrowserControl(string _operation) {
            if (_operation == "stop") { Disconnect(); return; }
            if (connection == null || !connection.Ready || working || running) return;
            switch (_operation) {
                case "step": if (!World.Done) _Run(Step); break;
                case "run": if (!World.Done) _Run(RunEpisode); break;
                case "reset": _Run(ResetEpisode); break;
                case "replay": SaveReplay(); break;
            }
        }
#endif
        private void OnGUI() {
            var previousSkin = GUI.skin;
            if (skin == null) {
                skin = Instantiate(GUI.skin);
                foreach (var style in new[] { skin.label, skin.button, skin.textField, skin.box }) {
                    style.fontSize = 18; style.normal.textColor = Color.white;
                }
                skin.button.fixedHeight = 28; skin.textField.fixedHeight = 28;
                skin.label.wordWrap = true;
            }
            GUI.skin = skin;
            GUILayout.BeginArea(new Rect(20, 20, Math.Max(240, Math.Min(620, Screen.width - 40)), Math.Max(180, Screen.height - 40)));
            scroll = GUILayout.BeginScrollView(scroll);
            GUILayout.Label("AIGCF — Python grid reference (A = agent; x right, y down)");
#if !UNITY_WEBGL || UNITY_EDITOR
            GUILayout.Label("Start the local host, then paste its URL and one-time ticket.");
            url = GUILayout.TextField(url);
            ticket = GUILayout.PasswordField(ticket, '*');
            GUI.enabled = !working && !running;
            if (GUILayout.Button("Connect")) { var secret = ticket; ticket = ""; _Run(() => Connect(url, secret)); }
            GUI.enabled = connection != null && connection.Ready && !working && !running;
            var canControl = GUI.enabled;
            GUI.enabled = canControl && !World.Done;
            if (GUILayout.Button("Run to result")) _Run(RunEpisode);
            if (GUILayout.Button("Run live")) _Run(() => RunLiveEpisode());
            if (GUILayout.Button("Step")) _Run(Step);
            GUI.enabled = canControl;
            if (GUILayout.Button("Reset episode")) _Run(ResetEpisode);
            if (GUILayout.Button("Verify action replay")) Status = "Replay: " + ReplayResult().ToString(Formatting.None);
            if (GUILayout.Button("Save verified replay")) {
                try { SaveReplay(); } catch (Exception error) { Status = "Replay export failed: " + error.GetType().Name; }
            }
            GUI.enabled = true;
            if (GUILayout.Button("Disconnect / Stop")) Disconnect();
#endif
            GUI.enabled = true;
            for (var y = 0; y < 5; y++) {
                GUILayout.BeginHorizontal();
                for (var x = 0; x < 5; x++) GUILayout.Box(World.X == x && World.Y == y ? "A" : x == 4 && y == 4 ? "Goal" : "·", GUILayout.Width(55), GUILayout.Height(44));
                GUILayout.EndHorizontal();
            }
            GUILayout.Label(Status); GUILayout.EndScrollView(); GUILayout.EndArea();
            GUI.skin = previousSkin;
        }
    }
}
