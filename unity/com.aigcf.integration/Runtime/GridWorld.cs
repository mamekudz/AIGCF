using System;
using Newtonsoft.Json.Linq;

namespace Aigcf {
    // Discrete reference task only. No Unity physics or autonomous clock.
    public sealed class GridWorld {
        public int X { get; private set; }
        public int Y { get; private set; }
        public int Tick { get; private set; }
        public bool Done => (X == 4 && Y == 4) || Tick == 40;

        public void Reset() { X = 0; Y = 0; Tick = 0; }
        public JObject Observe() => new JObject {
            ["position"] = new JArray(X, Y), ["target"] = new JArray(4, 4), ["bounds"] = new JArray(5, 5)
        };
        public JObject Result() => new JObject { ["success"] = X == 4 && Y == 4, ["steps"] = Tick };
        public void Apply(JObject _action) {
            if (Done) throw new InvalidOperationException("episode_finished");
            if (_action == null || _action.Count != 1 || _action["move"]?.Type != JTokenType.String)
                throw new ArgumentException("invalid_action");
            switch ((string)_action["move"]) {
                case "stay": break;
                case "right": X = Math.Min(4, X + 1); break;
                case "left": X = Math.Max(0, X - 1); break;
                case "down": Y = Math.Min(4, Y + 1); break;
                case "up": Y = Math.Max(0, Y - 1); break;
                default: throw new ArgumentException("invalid_action");
            }
            Tick++;
        }
    }
}
