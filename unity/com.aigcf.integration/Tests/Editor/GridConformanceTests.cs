using System;
using System.IO;
using Newtonsoft.Json.Linq;
using NUnit.Framework;

namespace Aigcf.Tests {
    public sealed class GridConformanceTests {
        private JObject Vector() => JObject.Parse(File.ReadAllText("Packages/com.aigcf.integration/Runtime/Data/grid-conformance.json"));
        [Test] public void SharedVectorAndReplay() {
            var vector = Vector(); var world = new GridWorld();
            Assert.IsTrue(JToken.DeepEquals(world.Observe(), vector["initial"]));
            foreach (JObject action in vector["actions"]) world.Apply(action);
            Assert.IsTrue(JToken.DeepEquals(world.Result(), vector["result"]));
            Assert.Throws<InvalidOperationException>(() => world.Apply(new JObject { ["move"] = "stay" }));
            world.Reset();
            foreach (JObject action in vector["actions"]) world.Apply(action);
            Assert.IsTrue(JToken.DeepEquals(world.Result(), vector["result"]));
        }
        [Test] public void BoundaryResetLimitAndInvalidAction() {
            var vector = Vector(); var world = new GridWorld();
            world.Apply((JObject)vector["boundary"]["action"]);
            Assert.IsTrue(JToken.DeepEquals(world.Observe()["position"], vector["boundary"]["position"]));
            foreach (var action in vector["invalidActions"]) Assert.Throws<ArgumentException>(() => world.Apply(action as JObject));
            world.Reset();
            for (var i = 0; i < (int)vector["limit"]["count"]; i++) world.Apply((JObject)vector["limit"]["action"]);
            Assert.IsTrue(world.Done); Assert.IsTrue(JToken.DeepEquals(world.Result(), vector["limit"]["result"]));
        }
    }
}
