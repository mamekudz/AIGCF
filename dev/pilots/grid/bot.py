"""Seedless grid reference bot for aigcf-process/1."""
import json
import sys

session = None
while True:
    raw = sys.stdin.buffer.readline(65537)
    if not raw:
        break
    if len(raw) > 65536:
        raise ValueError("frame_limit")
    request = json.loads(raw)
    if request["type"] == "hello":
        if session is not None or request["protocol"] != "aigcf-process/1" or request["profile"] != "grid-navigation/1":
            raise ValueError("incompatible_profile")
        session = request["session"]
        reply = {**request, "type": "ready"}
    else:
        if request["type"] != "observe" or request["session"] != session:
            raise ValueError("invalid_request")
        position = request["observation"]["position"]
        target = request["observation"]["target"]
        move = "right" if position[0] < target[0] else "down" if position[1] < target[1] else "stay"
        reply = {"type": "action", "id": request["id"], "session": session,
                 "episode": request["episode"], "action": {"move": move}}
    print(json.dumps(reply, allow_nan=False), flush=True)
