using System;
using System.Collections;
using System.IO;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace Aigcf.Tests {
    public sealed class GridPythonTests {
        [UnityTest] public IEnumerator RejectsIncompatibleAndMalformedPeers() {
            var url = Environment.GetEnvironmentVariable("AIGCF_UNITY_NEGATIVE_URL");
            if (string.IsNullOrEmpty(url)) Assert.Ignore("Run npm run test:unity for the negative peer fixture.");
            var profile = JObject.Parse(File.ReadAllText("Packages/com.aigcf.integration/Runtime/Data/grid-navigation.profile.json"));
            foreach (var kind in new[] { 'T', 'P', 'B', 'L', 'E', 'I' }) {
                using (var client = new CouplingConnection(profile, 500)) {
                    var task = client.Open(url, new string(kind, 43));
                    while (!task.IsCompleted) yield return null;
                    if (kind != 'T' && kind != 'P') {
                        Assert.IsFalse(task.IsFaulted, task.Exception?.ToString());
                        task = client.Request(new GridWorld().Observe(), 0);
                        while (!task.IsCompleted) yield return null;
                    }
                    Assert.IsTrue(task.IsFaulted || task.IsCanceled, "reject " + kind);
                    Assert.IsFalse(client.Ready);
                }
            }
        }
        private IEnumerator Await(Task _task) {
            var end = Time.realtimeSinceStartup + 15;
            while (!_task.IsCompleted && Time.realtimeSinceStartup < end) yield return null;
            Assert.IsTrue(_task.IsCompleted, "task deadline");
            if (_task.IsFaulted) throw _task.Exception;
            Assert.IsFalse(_task.IsCanceled);
        }
        [UnityTest] public IEnumerator SamePythonBotRunsAndResetsInUnity() {
            var url = Environment.GetEnvironmentVariable("AIGCF_UNITY_URL");
            var ticket = Environment.GetEnvironmentVariable("AIGCF_UNITY_TICKET");
            if (string.IsNullOrEmpty(ticket)) Assert.Ignore("Run npm run test:unity with AIGCF_UNITY and AIGCF_PYTHON.");
            var vector = JObject.Parse(File.ReadAllText("Packages/com.aigcf.integration/Runtime/Data/grid-conformance.json"));
#if UNITY_EDITOR
            UnityEditor.SceneManagement.EditorSceneManager.LoadSceneInPlayMode("Assets/AIGCF/Grid.unity", new UnityEngine.SceneManagement.LoadSceneParameters(UnityEngine.SceneManagement.LoadSceneMode.Single));
#endif
            yield return null;
            var demo = UnityEngine.Object.FindObjectOfType<GridDemo>();
            Assert.IsNotNull(demo, "reference scene must contain the configured component");
            Assert.IsNotNull(demo.Profile);
            try {
                yield return Await(Task.Run(() => Assert.Throws<InvalidOperationException>(() => demo.Disconnect())));
                yield return Await(demo.Connect(url, ticket));
                for (var run = 0; run < 2; run++) {
                    foreach (var expected in vector["actions"]) {
                        yield return Await(demo.Step());
                        Assert.IsTrue(JToken.DeepEquals(expected, demo.Actions[demo.Actions.Count - 1]));
                    }
                    Assert.IsTrue(JToken.DeepEquals(vector["result"], demo.World.Result()));
                    Assert.IsTrue(JToken.DeepEquals(vector["result"], demo.ReplayResult()));
                    yield return Await(demo.ResetEpisode());
                    Assert.IsTrue(JToken.DeepEquals(vector["initial"], demo.World.Observe()));
                }
                var pending = demo.Step();
                demo.gameObject.SetActive(false);
                while (!pending.IsCompleted) yield return null;
                Assert.IsTrue(pending.IsFaulted || pending.IsCanceled);
                Assert.AreEqual(0, demo.World.Tick, "late reply must not apply");
            } finally { demo.Disconnect(); }
        }
    }
}
