"""Standard-library REST client migrated from OxydClassics.

Public method and keyword names retain compatibility with existing game wrappers.
"""

import base64
import json
import math
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from .commands import COMMANDS


class Challenge:
    def __init__(self, base, *, timeout=180):
        parts = urlsplit(base)
        if parts.scheme not in ("http", "https") or not parts.netloc or parts.query or parts.fragment:
            raise ValueError("invalid_base_url")
        if isinstance(timeout, bool) or not isinstance(timeout, (int, float)) or not math.isfinite(timeout) or timeout <= 0:
            raise ValueError("invalid_timeout")
        self.base = base.rstrip("/")
        self.timeout = timeout
        self.id = None

    def _request(self, path, body=None, method=None):
        data = None if body is None else json.dumps(body, allow_nan=False).encode("utf-8")
        request = Request(self.base + path, data=data, method=method,
                          headers={"Content-Type": "application/json"})
        try:
            with urlopen(request, timeout=self.timeout) as reply:
                return json.load(reply)
        except HTTPError as exc:
            with exc:
                message = exc.read().decode("utf-8")
            raise ValueError(message) from exc

    def call(self, operation, body=None):
        method, path = COMMANDS[operation]
        if "{id}" in path:
            if not self.id:
                raise RuntimeError("Start a session first")
            path = path.format(id=self.id)
        return self._request(path, body, method)

    def capabilities(self):
        return self.call("capabilities")

    def catalog(self):
        return self.call("catalog")

    def create(self, **spec):
        self.close()
        result = self.call("create", spec)
        self.id = result["id"]
        return result

    def observe(self):
        return self.call("observe", {})

    def png(self):
        return base64.b64decode(self.observe()["png"])

    def step(self, ticks=1, **action):
        return self.sequence([dict(ticks=ticks, **action)])

    def sequence(self, inputs, at_tick=None):
        data = {"inputs": inputs}
        if at_tick is not None:
            data["atTick"] = at_tick
        return self.call("step", data)

    def predict(self, inputs):
        return self.call("predict", {"inputs": inputs})

    def reset(self):
        return self.call("reset", {})

    def result(self):
        return self.call("result")

    def timing(self):
        return self.call("timing")

    def export(self):
        return self.call("export")

    def report(self, replay):
        return self.call("report", {"replay": replay})

    def verify(self, replay):
        return self.call("verify", {"replay": replay})

    def close(self):
        if self.id:
            self.call("close")
            self.id = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()
