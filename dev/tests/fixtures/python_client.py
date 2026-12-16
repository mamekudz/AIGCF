"""Exercise the shared client against a live service, without third-party packages."""
import copy
import json
import sys
import unittest
from urllib.error import HTTPError
from urllib.request import urlopen

from challenge import Challenge

if sys.version_info < (3, 10):
    raise RuntimeError("Python 3.10 or later is required")

BASE = sys.argv[1]
MODE = sys.argv[2]
SPEC = {
    "game": "rotation", "generation": "rotation-v1", "bank": "sample",
    "platform": "virtual", "level": 1, "seed": 9, "mode": "reasoning"
}


class ClientTests(unittest.TestCase):
    def setUp(self):
        self.client = Challenge(BASE, timeout=10)

    def tearDown(self):
        self.client.close()

    def test_discovery_and_generated_contract(self):
        from aigcf import Challenge as Packaged, PROTOCOL_VERSION, __version__
        from aigcf.commands import COMMANDS
        self.assertIs(Packaged, Challenge)
        self.assertEqual(self.client.capabilities()["game"], "rotation")
        self.assertEqual(self.client.catalog()["version"], PROTOCOL_VERSION)
        self.assertEqual(__version__, sys.argv[3])
        with urlopen(BASE + "/commands.json") as response:
            registry = json.load(response)
        self.assertEqual(COMMANDS, {name: [entry["method"].upper(), entry["path"]] for name, entry in registry.items()})

    def test_attempts_replay_report_and_tampering(self):
        self.client.create(**SPEC)
        self.assertEqual(self.client.observe()["grid"], [[[0]]])
        self.client.step(rotate=-1)
        self.client.reset()
        self.client.sequence([{"ticks": 1, "rotate": 1}], at_tick=0)
        self.assertTrue(self.client.result()["solved"])
        self.assertEqual(self.client.timing()["ticks"], 2)
        replay = self.client.export()
        self.assertEqual(replay["result"]["attempts"], 2)
        self.assertTrue(self.client.verify(replay)["valid"])
        self.assertFalse(self.client.report(replay)["official"])
        altered = copy.deepcopy(replay)
        altered["result"]["ticks"] += 1
        self.assertFalse(self.client.verify(altered)["valid"])
        with self.assertRaisesRegex(ValueError, "replay_mismatch"):
            self.client.report(altered)

    def test_png_and_context_cleanup(self):
        with Challenge(BASE) as client:
            old_id = client.create(**SPEC)["id"]
            self.assertTrue(client.png().startswith(b"\x89PNG\r\n\x1a\n"))
        self.assertIsNone(client.id)
        client.close()
        with self.assertRaises(HTTPError):
            urlopen(BASE + "/sessions/" + old_id + "/result")

    def test_create_replaces_previous_session(self):
        old_id = self.client.create(**SPEC)["id"]
        new_id = self.client.create(**SPEC)["id"]
        self.assertNotEqual(old_id, new_id)
        with self.assertRaises(HTTPError):
            urlopen(BASE + "/sessions/" + old_id + "/result")

    def test_prediction_leaves_live_session_unchanged(self):
        self.client.create(**{**SPEC, "mode": "research"})
        self.assertEqual(self.client.predict([{"ticks": 1, "rotate": 1}])["status"], "won")
        self.assertEqual(self.client.result()["ticks"], 0)

    def test_server_errors_and_nonfinite_inputs(self):
        with self.assertRaisesRegex(RuntimeError, "Start a session first"):
            self.client.observe()
        with self.assertRaisesRegex(ValueError, "unsupported_game"):
            self.client.create(**{**SPEC, "game": "foreign"})
        self.assertIsNone(self.client.id)
        self.client.create(**SPEC)
        with self.assertRaises(ValueError):
            self.client.step(rotate=float("nan"))
        with self.assertRaisesRegex(ValueError, "invalid_request"):
            self.client.step(dx=1)
        with self.assertRaises(KeyError):
            self.client.call("heatmap")

    def test_explicit_endpoint_and_timeout(self):
        for value in (0, -1, float("nan"), float("inf"), True):
            with self.assertRaisesRegex(ValueError, "invalid_timeout"):
                Challenge(BASE, timeout=value)
        with self.assertRaises(TypeError):
            Challenge()
        with self.assertRaisesRegex(ValueError, "invalid_base_url"):
            Challenge("not-a-url")


def Smoke():
    with Challenge(BASE) as client:
        client.create(**SPEC)
        client.step(rotate=1)
        replay = client.export()
        assert client.verify(replay)["valid"]
        assert client.report(replay)["result"]["solved"]
    print("python-smoke-ok")


if MODE == "suite":
    unittest.main(argv=[sys.argv[0]], verbosity=2)
elif MODE == "handoff":
    with Challenge(BASE) as client:
        print(json.dumps(client.create(**SPEC)), flush=True)
        assert sys.stdin.readline().strip() == "continue"
        assert client.result()["solved"]
        assert client.verify(client.export())["valid"]
    print("python-handoff-ok", flush=True)
elif MODE == "game":
    spec = json.loads(sys.argv[3])
    with Challenge(BASE) as client:
        assert client.capabilities()["game"] == spec["game"]
        client.create(**spec)
        assert client.png().startswith(b"\x89PNG")
        client.step(3)
        client.reset()
        replay = client.export()
        assert replay["result"]["ticks"] == 3
        assert client.verify(replay)["valid"]
        assert client.report(replay)["official"] is False
    print("python-game-ok")
else:
    Smoke()
