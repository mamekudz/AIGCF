"""Prepare, verify, or install explicitly supplied AIGCF/Bolo tester bundles.

Only Python's standard library is needed. No package is downloaded by this tool;
npm ci retrieves the locked AIGCF dependencies during installation.
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

MAX_BYTES = 128 * 1024 * 1024
MAX_FILES = 4000
FORMAT = "aigcf-tester-set/1"


def _Hash(_data):
    return hashlib.sha256(_data).hexdigest()


def _Json(_path):
    return json.loads(_path.read_text(encoding="utf-8"))


def _Name(_name):
    if not isinstance(_name, str) or not re.fullmatch(r"[A-Za-z0-9_./-]+", _name):
        raise ValueError("invalid_bundle_path")
    parts = _name.split("/")
    if any(part in ("", ".", "..") or part.endswith(".") for part in parts):
        raise ValueError("invalid_bundle_path")
    if any(part.split(".")[0].upper() in {"CON", "PRN", "AUX", "NUL", *[f"COM{i}" for i in range(10)], *[f"LPT{i}" for i in range(10)]} for part in parts):
        raise ValueError("reserved_bundle_path")
    return _name


def Pack(_recipe, _archive):
    recipe = _Json(_recipe)
    names = [_Name(row["name"]) for row in recipe]
    if len(set(name.lower() for name in names)) != len(names):
        raise ValueError("duplicate_bundle_path")
    hashes = {}
    with zipfile.ZipFile(_archive, "x", compression=zipfile.ZIP_STORED) as archive:
        for row in sorted(recipe, key=lambda _row: _row["name"]):
            data = Path(row["source"]).read_bytes()
            info = zipfile.ZipInfo(row["name"], date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, data)
            hashes[row["name"]] = _Hash(data)
    return {"sha256": _Hash(_archive.read_bytes()), "bytes": _archive.stat().st_size, "files": hashes}


def Verify(_manifest):
    manifest = _Json(_manifest)
    if manifest.get("format") != FORMAT or set(manifest.get("artifacts", {})) != {"AIGCF", "Bolo"}:
        raise ValueError("invalid_tester_manifest")
    if manifest.get("installerSha256") != _Hash(Path(__file__).read_bytes()):
        raise ValueError("installer_hash_mismatch")
    for product, artifact in manifest["artifacts"].items():
        name = _Name(artifact["name"])
        if "/" in name:
            raise ValueError("invalid_archive_name")
        archivePath = _manifest.parent / name
        if archivePath.stat().st_size != artifact["bytes"] or archivePath.stat().st_size > MAX_BYTES:
            raise ValueError("archive_size_mismatch")
        if _Hash(archivePath.read_bytes()) != artifact["sha256"]:
            raise ValueError("archive_hash_mismatch")
        with zipfile.ZipFile(archivePath) as archive:
            infos = archive.infolist()
            names = [_Name(info.filename) for info in infos]
            if len(names) > MAX_FILES or len(set(name.lower() for name in names)) != len(names):
                raise ValueError("duplicate_or_excessive_entries")
            if set(names) != set(artifact["files"]):
                raise ValueError("archive_inventory_mismatch")
            if sum(info.file_size for info in infos) > MAX_BYTES:
                raise ValueError("expanded_size_limit")
            for info in infos:
                mode = info.external_attr >> 16
                if not info.filename.startswith(product + "/") or info.is_dir() or stat.S_ISLNK(mode):
                    raise ValueError("invalid_archive_entry")
                if stat.S_IFMT(mode) not in (0, stat.S_IFREG):
                    raise ValueError("nonregular_archive_entry")
                if _Hash(archive.read(info)) != artifact["files"][info.filename]:
                    raise ValueError("file_hash_mismatch")
    return manifest


def _Tools():
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not node or not npm:
        raise RuntimeError("Node.js 22.19+ and npm must be available on PATH.")
    version = subprocess.check_output([node, "-p", "process.versions.node"], text=True).strip()
    if tuple(int(part) for part in version.split(".")[:2]) < (22, 19):
        raise RuntimeError("Node.js 22.19 or later is required.")
    npmPath = Path(npm).resolve()
    npmCli = npmPath.parent / "node_modules/npm/bin/npm-cli.js" if os.name == "nt" else npmPath
    if not npmCli.is_file():
        raise RuntimeError("The npm CLI is missing beside its launcher.")
    # Invoke JavaScript directly, avoiding a shell and Windows .cmd quoting.
    return node, npmCli


def Install(_manifest, _target):
    manifest = Verify(_manifest)
    node, npm = _Tools()
    target = _target.absolute()
    if target.exists() or target.is_symlink():
        raise ValueError("Installation requires a new target directory; existing data is never overwritten.")
    target.parent.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix=".aigcf-install-", dir=target.parent))
    try:
        for product, artifact in manifest["artifacts"].items():
            with zipfile.ZipFile(_manifest.parent / artifact["name"]) as archive:
                for info in archive.infolist():
                    name = _Name(info.filename)
                    if not name.startswith(product + "/") or name not in artifact["files"]:
                        raise ValueError("archive_changed_after_verification")
                    data = archive.read(info)
                    if _Hash(data) != artifact["files"][info.filename]:
                        raise ValueError("archive_changed_after_verification")
                    destination = stage.joinpath(*PurePosixPath(name).parts)
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    with destination.open("xb") as output:
                        output.write(data)
        # Move before npm creates local links so their absolute targets remain valid.
        target.mkdir()
        for entry in stage.iterdir():
            entry.rename(target / entry.name)
        stage.rmdir()
        shutil.copyfile(_manifest, target / "tester-release.json")
        state = {"format": FORMAT, "aigcf": manifest["aigcf"], "status": "installing"}
        stateFile = target / "installation.json"
        stateFile.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
        environment = dict(os.environ, PYTHONNOUSERSITE="1", PYTHONUTF8="1")
        try:
            with (target / "install.log").open("w", encoding="utf-8") as log:
                for folder, extra in [("AIGCF", []), ("Bolo/ai-challenge", ["--offline"])]:
                    command = [node, str(npm), "ci", "--ignore-scripts", "--no-audit", "--no-fund", *extra]
                    subprocess.run(command, cwd=target / folder, env=environment,
                                   stdout=log, stderr=subprocess.STDOUT, check=True, timeout=300)
                subprocess.run([node, "--input-type=module", "-e", "import('aigcf/core').then(m=>{if(!m.Challenge)process.exit(1)})"],
                               cwd=target / "Bolo/ai-challenge", env=environment,
                               stdout=log, stderr=subprocess.STDOUT, check=True, timeout=30)
            shutil.copyfile(target / "AIGCF/dev/pilots/bolo-reference/run-installed.mjs", target / "run-bolo.mjs")
            state["status"] = "ready"
        except BaseException:
            state["status"] = "failed"
            raise
        finally:
            stateFile.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    except BaseException:
        # Preserve partial files for diagnosis; never recursively delete user paths.
        print("Installation failed; inspect the target or staging directory: " + str(stage), file=sys.stderr)
        raise
    return {"target": str(target), "status": "ready", "aigcf": manifest["aigcf"]}


def Main():
    if sys.version_info < (3, 10):
        raise RuntimeError("Python 3.10 or later is required.")
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    pack = commands.add_parser("pack")
    pack.add_argument("recipe", type=Path)
    pack.add_argument("archive", type=Path)
    for name in ("verify", "install"):
        command = commands.add_parser(name)
        command.add_argument("manifest", type=Path)
        if name == "install":
            command.add_argument("target", type=Path)
    args = parser.parse_args()
    if args.command == "pack":
        result = Pack(args.recipe, args.archive)
    elif args.command == "verify":
        result = {"verified": True, "aigcf": Verify(args.manifest)["aigcf"]}
    else:
        result = Install(args.manifest, args.target)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    try:
        Main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
