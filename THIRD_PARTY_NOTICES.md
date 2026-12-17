# Third-party and pre-existing rights

The root LICENSE covers only rights the project rights holder can grant.
Component-specific licenses, copyright notices and existing permissions take
precedence for the material they cover. Preserve the full applicable license
texts and required attributions in redistributed components.

- `dev/vendor/i18xe-sync/`: imported i18xe-sync 1.6.0 parser utilities;
  the complete MIT terms are in `dev/vendor/i18xe-sync/LICENSE`. File-specific
  historical notices remain unchanged; `dev/vendor/i18xe-sync/ATTRIBUTION.md`
  records the source of the supplemented license text and its scope.
  `dev/vendor/provenance.json` records original source hashes and supplement hashes.
- npm dependencies, including `ws`, and build tools retain their own licenses.
  AIGCF's proprietary terms do not replace those licenses.
- `ws@8.23.3`: MIT; its unmodified license is also supplied in
  `licenses/ws.LICENSE`. The npm dependency retains its own upstream notices.
  The vendored i18xe-sync parser is a development tool and is not included in
  AIGCF's npm runtime package. Build dependencies are not relicensed by AIGCF.
- The standalone Python client carries its own scoped THIRD_PARTY_NOTICES.md,
  LICENSE and RIGHTS.md. It declares no third-party runtime dependencies.
- Optional training environments, including NumPy and any bundled binary
  libraries, require their own distribution-specific notices if redistributed.
  They are not included in AIGCF's runtime packages by this notice.
- The migrated OxydClassics framework code has its provenance recorded in
  `dev/migration-source.json`; migration alone does not establish a new chain
  of title or change earlier permissions.

This is an initial inventory, not a certification of a complete rights audit.
Historical publishing contracts, commissioned artwork/music, translations and
external contributions must be checked before relicensing or commercial reuse.
Do not treat an absent license file as evidence of ownership. No third-party
component is relicensed by the addition of the root LICENSE.

## Standalone Windows native service beta

The optional installer bundles the unmodified Node.js 22.19.0 Windows x64 runtime. Its complete license and bundled dependency notices are in `licenses/node-v22.19.0.LICENSE` in the source repository and `runtime/LICENSE` inside the installed payload. Official origin and checksums are recorded in `dev/native-runtime.json`. Node.js is not included in the Chrome extension ZIP.

The native Bolo reference rule function is extracted from Bolo; its source hash and extraction boundary are recorded in `dev/pilots/bolo-native/provenance.json`. No Bolo engine, game assets or trained weights are bundled with the native service.
