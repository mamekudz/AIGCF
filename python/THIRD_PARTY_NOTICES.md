# Python client: third-party and pre-existing rights

This document covers the standalone AIGCF Python client distribution.
The accompanying LICENSE applies only to rights the project rights holder can
grant. RIGHTS.md explains its scope. Existing valid licenses and permissions
remain unaffected.

The client uses the Python standard library and declares no third-party runtime
dependencies. The Python interpreter and its standard library are not bundled;
their own licenses continue to apply. Setuptools is a build tool, not a component
included in the client wheel. The JavaScript ws dependency, vendored i18xe-sync
parser, games, game assets, NumPy training environment, datasets and trained
models are not included in this standalone client distribution.

Parts of the client were migrated from OxydClassics. The repository records
their origin and hashes in
[dev/migration-source.json](https://github.com/mamekudz/AIGCF/blob/main/dev/migration-source.json).
Migration does not establish a new chain of title or change earlier permissions.
Historical contracts and contribution rights must be checked before promising
exclusive ownership or additional commercial rights.

The wider development repository has its own
[third-party inventory](https://github.com/mamekudz/AIGCF/blob/main/THIRD_PARTY_NOTICES.md).
That inventory does not make those components part of this Python package.
