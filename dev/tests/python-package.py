"""Verify actual wheel and sdist legal payloads: python python-package.py SOURCE DIST."""

from pathlib import Path
import sys
import tarfile
import zipfile

source, dist = map(Path, sys.argv[1:])
legal = ["LICENSE", "RIGHTS.md", "THIRD_PARTY_NOTICES.md", "AI_POLICY.json", "TDM_POLICY.md"]
wheels = list(dist.glob("*.whl"))
sdists = list(dist.glob("*.tar.gz"))
assert len(wheels) == len(sdists) == 1, "Expected one wheel and one source archive"
with zipfile.ZipFile(wheels[0]) as wheel:
    for name in legal:
        entries = [p for p in wheel.namelist() if p.endswith(".dist-info/licenses/" + name)]
        assert len(entries) == 1, name
        assert wheel.read(entries[0]) == (source / name).read_bytes(), name
    metadata = wheel.read(next(p for p in wheel.namelist() if p.endswith(".dist-info/METADATA"))).decode()
    assert "License-Expression: LicenseRef-AIGCF-Limited-Use" in metadata
    for name in legal:
        assert "License-File: " + name in metadata, name
    assert "Requires-Dist:" not in metadata, "Standalone client must not acquire runtime dependencies"
with tarfile.open(sdists[0], "r:gz") as archive:
    for name in legal:
        entries = [m for m in archive.getmembers() if len(m.name.split("/")) == 2 and m.name.endswith("/" + name)]
        assert len(entries) == 1, name
        assert archive.extractfile(entries[0]).read() == (source / name).read_bytes(), name
print("Wheel and sdist contain complete, identical legal documents and correct metadata.")
