"""Archive boundary regression tests; no game sources or network required."""

import hashlib
import importlib.util
import json
from pathlib import Path
import stat
import sys
import tempfile
import unittest
import zipfile

SPEC = importlib.util.spec_from_file_location("bundle", sys.argv.pop(1))
BUNDLE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BUNDLE)


class BundleTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="aigcf-bundle-test-")
        self.root = Path(self.temporary.name)
        self.manifest = {"format": BUNDLE.FORMAT, "aigcf": "test",
                         "installerSha256": hashlib.sha256(Path(BUNDLE.__file__).read_bytes()).hexdigest(),
                         "artifacts": {}}
        for product in ("AIGCF", "Bolo"):
            source = self.root / (product + ".txt")
            source.write_text(product, encoding="utf-8")
            recipe = self.root / (product + ".json")
            recipe.write_text(json.dumps([{"name": product + "/file.txt", "source": str(source)}]))
            artifact = BUNDLE.Pack(recipe, self.root / (product + ".zip"))
            artifact["name"] = product + ".zip"
            self.manifest["artifacts"][product] = artifact
        self.file = self.root / "release.json"
        self.Save()

    def tearDown(self):
        self.temporary.cleanup()

    def Save(self):
        self.file.write_text(json.dumps(self.manifest), encoding="utf-8")

    def ReplaceArchive(self, _entries):
        archivePath = self.root / "Bolo.zip"
        files = {}
        with zipfile.ZipFile(archivePath, "w") as archive:
            for name, mode in _entries:
                info = zipfile.ZipInfo(name)
                info.create_system = 3
                info.external_attr = mode << 16
                archive.writestr(info, b"test")
                files[name] = hashlib.sha256(b"test").hexdigest()
        self.manifest["artifacts"]["Bolo"].update(sha256=hashlib.sha256(archivePath.read_bytes()).hexdigest(),
                                                   bytes=archivePath.stat().st_size, files=files)
        self.Save()

    def test_deterministic_archive_and_valid_set(self):
        duplicate = self.root / "duplicate.zip"
        BUNDLE.Pack(self.root / "AIGCF.json", duplicate)
        self.assertEqual(duplicate.read_bytes(), (self.root / "AIGCF.zip").read_bytes())
        self.assertEqual(BUNDLE.Verify(self.file)["aigcf"], "test")

    def test_corruption_and_wrong_installer(self):
        archive = self.root / "Bolo.zip"
        archive.write_bytes(archive.read_bytes() + b"injected")
        with self.assertRaisesRegex(ValueError, "archive_size_mismatch"):
            BUNDLE.Verify(self.file)
        self.manifest["installerSha256"] = "0" * 64
        self.Save()
        with self.assertRaisesRegex(ValueError, "installer_hash_mismatch"):
            BUNDLE.Verify(self.file)

    def test_paths_links_case_collisions_and_cross_product_entries(self):
        for entries in [[("Bolo/../../outside", stat.S_IFREG)], [("/absolute", stat.S_IFREG)],
                        [("Bolo/CON.txt", stat.S_IFREG)], [("Bolo/link", stat.S_IFLNK)],
                        [("AIGCF/file.txt", stat.S_IFREG)],
                        [("Bolo/File", stat.S_IFREG), ("Bolo/file", stat.S_IFREG)]]:
            with self.subTest(entries=entries):
                self.ReplaceArchive(entries)
                with self.assertRaises(ValueError):
                    BUNDLE.Verify(self.file)

    def test_missing_and_changed_inventory(self):
        del self.manifest["artifacts"]["Bolo"]["files"]["Bolo/file.txt"]
        self.Save()
        with self.assertRaisesRegex(ValueError, "inventory"):
            BUNDLE.Verify(self.file)


if __name__ == "__main__":
    unittest.main()
