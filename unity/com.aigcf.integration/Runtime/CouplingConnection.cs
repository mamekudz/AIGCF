using System;
using System.IO;
using System.Net.WebSockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Aigcf {
    // Shared protocol checks over native or browser transport. No process launcher or engine clock.
    public sealed class CouplingConnection : IDisposable {
#if UNITY_WEBGL && !UNITY_EDITOR
        private readonly BrowserSocket socket = BrowserSocket.Create();
#else
        private readonly ClientWebSocket socket = new ClientWebSocket();
#endif
        private readonly CancellationTokenSource lifetime = new CancellationTokenSource();
        private readonly JObject profile;
        private readonly int timeoutMs;
        private int busy;
        private bool used;
        private volatile bool stopped;
        private long sequence;
        private int nextTick;
        public string Episode { get; private set; }
        public bool Ready { get; private set; }

        public CouplingConnection(JObject _profile, int _timeoutMs = 5000) {
#if UNITY_WEBGL && !UNITY_EDITOR
            socket.Closed += Stop;
#endif
            if (_profile == null || (string)_profile["contract"] != "aigcf-game/1" ||
                (string)_profile["capabilities"]?["timeAuthorities"]?["steps"] != "host" ||
                (string)_profile["seed"] != "none" || _timeoutMs < 1 || _timeoutMs > 120000)
                throw new ArgumentException("unsupported_step_profile");
            profile = (JObject)_profile.DeepClone(); timeoutMs = _timeoutMs;
        }

        public async Task Open(string _url, string _ticket, string _origin = "http://127.0.0.1") {
            if (used || stopped) throw new InvalidOperationException("connection_already_used");
            used = true;
            var url = new Uri(_url);
            if (url.Scheme != "ws" || url.Host != "127.0.0.1" || url.AbsolutePath != "/couple" ||
                url.Query != "" || url.Fragment != "" || url.UserInfo != "" ||
                !Regex.IsMatch(_ticket ?? "", "^[A-Za-z0-9_-]{43}$")) throw new ArgumentException("invalid_coupling_credentials");
#if !UNITY_WEBGL || UNITY_EDITOR
            socket.Options.SetRequestHeader("Origin", _origin);
#endif
            using (var deadline = CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token)) {
#if !UNITY_WEBGL || UNITY_EDITOR
                deadline.CancelAfter(timeoutMs);
#endif
                try {
#if UNITY_WEBGL && !UNITY_EDITOR
                    await socket.Open(_url, timeoutMs);
#else
                    await socket.ConnectAsync(url, deadline.Token);
#endif
                    var reply = await _Exchange(new JObject { ["type"] = "pair", ["protocol"] = "aigcf-browser/1", ["ticket"] = _ticket }, deadline.Token);
                    _ticket = null;
                    _Fields(reply, "type", "protocol", "session", "episode", "profile", "mode", "timeAuthority", "options");
                    if ((string)reply["type"] != "paired" || (string)reply["protocol"] != "aigcf-browser/1" ||
                        !JToken.DeepEquals(reply["profile"], profile) || (string)reply["mode"] != "steps" ||
                        (string)reply["timeAuthority"] != "host" || !(reply["options"] is JObject options) || options.Count != 0 ||
                        !Guid.TryParse((string)reply["session"], out _) || !Guid.TryParse((string)reply["episode"], out _))
                        throw new InvalidDataException("incompatible_profile");
                    if (stopped) throw new OperationCanceledException();
                    Episode = (string)reply["episode"]; Ready = true;
                } catch { Stop(); throw; }
            }
        }

        public async Task<JObject> Request(JObject _observation, int _tick) {
            if (!Ready || stopped || Interlocked.CompareExchange(ref busy, 1, 0) != 0)
                throw new InvalidOperationException("connection_not_ready_or_busy");
            try {
                if (_tick != nextTick) throw new InvalidOperationException("stale_tick");
                var episode = Episode;
                var id = ++sequence;
                var reply = await _TimedExchange(new JObject { ["type"] = "observe", ["id"] = id, ["episode"] = episode, ["tick"] = _tick, ["data"] = _observation });
                _Fields(reply, "type", "id", "episode", "tick", "data");
                if (stopped || reply["id"]?.Type != JTokenType.Integer || reply["tick"]?.Type != JTokenType.Integer || (string)reply["type"] != "action" || (long?)reply["id"] != id ||
                    (string)reply["episode"] != episode || (int?)reply["tick"] != _tick || !(reply["data"] is JObject action))
                    throw new InvalidDataException("stale_action");
                nextTick++;
                return action;
            } catch { Stop(); throw; }
            finally { Interlocked.Exchange(ref busy, 0); }
        }

        public async Task Reset() {
            if (!Ready || stopped || (bool?)profile["capabilities"]?["reset"] != true || Interlocked.CompareExchange(ref busy, 1, 0) != 0)
                throw new InvalidOperationException("reset_unavailable");
            try {
                var id = ++sequence;
                var reply = await _TimedExchange(new JObject { ["type"] = "reset", ["id"] = id, ["episode"] = Episode, ["options"] = new JObject() });
                _Fields(reply, "type", "id", "episode", "options");
                if (stopped || reply["id"]?.Type != JTokenType.Integer || (string)reply["type"] != "reset" || (long?)reply["id"] != id ||
                    !(reply["options"] is JObject options) || options.Count != 0 ||
                    !Guid.TryParse((string)reply["episode"], out _) || (string)reply["episode"] == Episode)
                    throw new InvalidDataException("invalid_reset");
                Episode = (string)reply["episode"]; nextTick = 0;
            } catch { Stop(); throw; }
            finally { Interlocked.Exchange(ref busy, 0); }
        }

        private async Task<JObject> _TimedExchange(JObject _request) {
            using (var deadline = CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token)) {
#if !UNITY_WEBGL || UNITY_EDITOR
                deadline.CancelAfter(timeoutMs);
#endif
                return await _Exchange(_request, deadline.Token);
            }
        }

        private static void _Fields(JObject _value, params string[] _keys) {
            if (_value.Count != _keys.Length) throw new InvalidDataException("invalid_fields");
            foreach (var property in _value.Properties()) {
                if (Array.IndexOf(_keys, property.Name) < 0) throw new InvalidDataException("invalid_fields");
            }
        }

        private async Task<JObject> _Exchange(JObject _request, CancellationToken _token) {
            var data = Encoding.UTF8.GetBytes(_request.ToString(Formatting.None));
            if (data.Length > 65536) throw new InvalidDataException("frame_limit");
#if UNITY_WEBGL && !UNITY_EDITOR
            var text = await socket.Exchange(_request.ToString(Formatting.None), timeoutMs);
            return _Parse(text);
#else
            await socket.SendAsync(new ArraySegment<byte>(data), WebSocketMessageType.Text, true, _token);
            var buffer = new byte[4096];
            using (var message = new MemoryStream()) {
                WebSocketReceiveResult result;
                do {
                    result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), _token);
                    if (result.MessageType != WebSocketMessageType.Text || message.Length + result.Count > 65536)
                        throw new InvalidDataException("invalid_frame");
                    message.Write(buffer, 0, result.Count);
                } while (!result.EndOfMessage);
                var text = new UTF8Encoding(false, true).GetString(message.ToArray());
                return _Parse(text);
            }
#endif
        }
        private static JObject _Parse(string _text) {
                using (var reader = new JsonTextReader(new StringReader(_text)) { MaxDepth = 32, DateParseHandling = DateParseHandling.None }) {
                    var reply = JObject.Load(reader, new JsonLoadSettings { DuplicatePropertyNameHandling = DuplicatePropertyNameHandling.Error });
                    if (reader.Read()) throw new InvalidDataException("trailing_json");
                    return reply;
                }
        }

        public void Stop() {
            if (stopped) return;
            stopped = true; Ready = false; lifetime.Cancel(); socket.Abort();
        }
        public void Dispose() { Stop(); socket.Dispose(); lifetime.Dispose(); }
    }
}
