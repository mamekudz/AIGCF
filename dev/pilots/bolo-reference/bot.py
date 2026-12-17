"""Small REST example using the existing Bolo tracking-1 practice policy.

Policy source: dev/pilots/bolo-native/rules.mjs (original Bolo bot.mjs).
This is privileged public practice on a known seed, not training or a blind test.
"""

import argparse
import json
import math
import platform
import sys
import time
from pathlib import Path

from aigcf import Challenge


def _Clamp(_value):
    # Match JavaScript Math.round, including negative half-integers.
    return max(-16, min(16, math.floor(_value + 0.5)))


def Action(_observation):
    tick = _observation["tick"]
    ball = _observation["research"]["ball"]
    paddle = _observation["research"]["paddle"]
    offset = math.sin((tick + 58) / 10) * 23
    return {
        "ticks": 4,
        "dx": _Clamp((ball["x"] - paddle["x"] + offset + ball["vx"] * 3) / 6),
        "dy": _Clamp((ball["y"] - paddle["y"] + (10 if tick % 48 < 24 else 48)) / 6),
    }


def Play(_url, _steps=480):
    if not 1 <= _steps <= 480:
        raise ValueError("invalid_steps")
    with Challenge(_url, timeout=30) as client:
        client.create(game="bolo", generation="bolo-classic", bank="original",
                      platform="atari-st-mono", level=1, seed=7, mode="research",
                      participant="bot", control="reactive", discipline="simulation-time",
                      policy="practice", agent={
                          "method": "classical", "botVersion": "1.0.0",
                          "rulesVersion": "tracking-1", "study": "retry",
                          "trainingSet": "original/1/7", "checkpoint": "tracking-1",
                          "software": "Python", "softwareVersion": platform.python_version(),
                      })
        status = "running"
        for _index in range(_steps):
            # Stay below the service's 24 observations/s and 100 requests/s.
            # This delays the client only, not the controlled simulation clock.
            time.sleep(0.075)
            observation = client.observe()
            status = client.step(**Action(observation))["status"]
            if status != "running":
                break
        result = client.result()
        replay = client.export()
        verification = client.verify(replay)
        return {"result": result, "replay": replay, "verification": verification,
                "stopReason": "step_limit" if status == "running" else status,
                "python": platform.python_version()}


def Main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--steps", type=int, default=480)
    parser.add_argument("--verify", type=Path)
    args = parser.parse_args()
    if sys.version_info < (3, 10):
        raise RuntimeError("python_3_10_required")
    if args.verify:
        with Challenge(args.url, timeout=30) as client:
            output = {"verification": client.verify(json.loads(args.verify.read_text(encoding="utf-8")))}
    else:
        output = Play(args.url, args.steps)
    print(json.dumps(output, allow_nan=False))
    return 0 if output["verification"]["valid"] else 1


if __name__ == "__main__":
    try:
        sys.exit(Main())
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
