# Migration to µJS2XXL

The annotated JavaScript converter formerly named µJS2CS is now **µJS2XXL**. Its project/repository name is `microJS2XXL`, and its npm package is `gulp-mu-js2xxl`.

```sh
npm uninstall gulp-mu-js2cs
npm install --save-dev gulp-mu-js2xxl@0.7.0
```

Update converter imports in application code and Gulp tasks to `gulp-mu-js2xxl`. Public conversion APIs, CS/UCS metadata, µVary class artifacts and µBuildFilter handoff formats remain unchanged from converter 0.6.0. C#, C++20 and the documented Rust/WebAssembly paths retain their existing scope. Old package versions and historical compatibility evidence remain available under their original names. Before registry publication, use the supplied local 0.7.0 archive instead.

[Converter documentation and µLib support boundaries](https://github.com/mamekudz/microJS2XXL). µLib-based annotated methods are subject to the same documented subset; the converter does not automatically port the entire browser library or provide its platform services.

## Deutsch

Für bestehende Konvertierungsaufgaben das Paket `gulp-mu-js2cs` durch `gulp-mu-js2xxl@0.7.0` ersetzen und Imports anpassen. Produktname: µJS2XXL; Projekt- und Verzeichnisname: microJS2XXL. APIs, CS/UCS-Markierungen und vorhandene Konvertierungsregeln bleiben erhalten. Historische Abnahmen und alte Paketversionen behalten ihre ursprünglichen Namen.

Diese Dokumentationsmigration veröffentlicht keine Folgeversion dieses Verbraucherprojekts. µGulp 5.0 ist ausdrücklich nicht Teil der Veröffentlichung.
