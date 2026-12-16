"""Shared AI Game Challenge Framework client; no network activity on import."""

from ._version import __version__, PROTOCOL_VERSION
from .challenge import Challenge

__all__ = ["Challenge", "PROTOCOL_VERSION", "__version__"]
