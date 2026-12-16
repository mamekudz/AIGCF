# Vendored i18xe-sync (parse-only)

Copy of `i18xe-sync@1.6.0` `lib/` used by `src/engine/I18xGulpSync.mjs` so the packaged
extension can scan gulp phrases without a workspace `node_modules` install
(`BUILD_PACKAGE` stages with `dependencies: false`).

Refresh from an install of [i18xe-sync](https://www.npmjs.com/package/i18xe-sync):

```bash
cp -R node_modules/i18xe-sync/lib/* src/vendor/i18xe-sync/
```

Do not import the full CLI (`index.js`) here — only `i18x.parse` and its lib deps.
