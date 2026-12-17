"""Tracking-1 through the local aigcf-process/1 protocol; no network access."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "python"))
from bot import Action


def Main():
    session = None
    for raw in sys.stdin.buffer:
        if len(raw) > 1048576:
            raise ValueError("frame_limit")
        message = json.loads(raw)
        if message["type"] == "hello":
            if session is not None or message["protocol"] != "aigcf-process/1" or message["profile"] != "bolo-tracking/1":
                raise ValueError("incompatible_profile")
            session = message["session"]
            reply = {**message, "type": "ready"}
        else:
            if session is None or message["type"] != "observe" or message["session"] != session:
                raise ValueError("invalid_request")
            reply = {"type": "action", "session": session, "id": message["id"],
                     "episode": message["episode"], "action": Action(message["observation"])}
        print(json.dumps(reply, allow_nan=False), flush=True)


if __name__ == "__main__":
    try:
        Main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
