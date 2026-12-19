import { PrepareNativeBeta } from "./dev/tools/native-beta.mjs";
import { PrepareTesterKit } from "./dev/tools/tester-kit.mjs";
import { PublishNativeBeta } from "./dev/tools/native-release.mjs";
import { ServeBoloPilot, StopBoloPilot } from "./dev/tools/bolo-pilot.mjs";
import { PreparePrivateGit, PublishPrivateGit } from "./dev/tools/private-git.mjs";
import { LogAccordion } from "gulp-mu-gulp-api";
import { ROOT, ReadJson, Version, Git, Run, Exclusive, RemoveGenerated } from "./dev/tools/core.mjs";
import { BuildDocs, DocsDiff } from "./dev/tools/docs.mjs";
import { BuildProject, CheckProject, CheckDependencies, CheckI18x, ExtractI18x } from "./dev/tools/checks.mjs";
import { ExportPublic, VerifyExport, PrepareGit, PublishGit } from "./dev/tools/publication.mjs";
import { BackupNas } from "./dev/tools/maintenance.mjs";
import { ServeDocs, StopDocs } from "./dev/tools/preview.mjs";
import { PrepareServer, ServerStatus, PublishServer, RollbackServer } from "./dev/tools/server.mjs";
import { RunLinuxGrid } from "./dev/tools/linux-grid.mjs";

export const µProjectTitle = "AIGCF";
export const µGroups = { collapsed: "all" };
export const µI18xContext = { project: "AIGCF", get version() { return Version(); } };

async function Info() {
    console.log('AIGCF <version/> — AI Game Challenge Framework<context="build message"/>'.i18xTrans({ version: Version() }));
    console.log('Project root: <root/><context="build message"/>'.i18xTrans({ root: ROOT }));
    console.log('Sources: dev/tools, dev/docs, i18x/gulp. Generated package: dist/public. Local state: .local.<context="build message"/>'.i18xTrans());
}
async function Releases() {
    LogAccordion({ title: 'Release history<context="release history title"/>'.i18xTrans(), items: ReadJson("RELEASES.json").map((_entry, _index) => ({
        summary: `v${_entry.main}.${_entry.minor}.${_entry.revision} · ` + (_entry.date || 'In development<context="release status"/>'.i18xTrans()),
        open: _index === 0,
        lines: _entry.info.map((_line) => _line.i18xTrans())
    })) });
}
async function GitStatus() {
    console.log(Git("status", "--short", "--branch"));
    console.log(Git("remote", "-v"));
    console.log('Publication target: mamekudz/AIGCF, branch main.<context="build message"/>'.i18xTrans());
}
async function Build() { await Exclusive(BuildProject); }
async function Check() { CheckProject(); }
async function Test() { await Exclusive(() => { BuildProject(); Run(process.execPath, ["--test", "dev/tests/project.test.mjs", "dev/tests/challenge.test.mjs", "dev/tests/input-limits.test.mjs", "dev/tests/transport.test.mjs", "dev/tests/python.test.mjs", "dev/tests/bolo-reference.test.mjs", "dev/tests/tester-kit.test.mjs", "dev/tests/clock.test.mjs", "dev/tests/browser-agent.test.mjs", "dev/tests/bolo-native.test.mjs", "dev/tests/extension-version.test.mjs", "dev/tests/bolo-replay-analysis.test.mjs", "dev/tests/bolo-learning.test.mjs", "dev/tests/private-git.test.mjs", "dev/tests/heatmap.test.mjs", "dev/tests/multiplayer.test.mjs", "dev/tests/package.test.mjs", "dev/tests/coupling-tls.test.mjs", "dev/tests/coupling-live.test.mjs"], { stdio: "inherit" }); }); }
async function PilotServe() { await ServeBoloPilot(); }
async function PilotStop() { await StopBoloPilot(); }
async function Serve() { await ServeDocs(); }
async function Stop() { await StopDocs(); }
async function Dependencies() { CheckDependencies(); }
async function Clean() { await Exclusive(() => { RemoveGenerated("dist"); RemoveGenerated("temp"); RemoveGenerated(".local/i18x-report.json"); }); }
async function Backup() { await Exclusive(BackupNas); }
async function BackupCheck() { BackupNas({ dryRun: true }); }
async function I18xCheck() { CheckI18x(); }
async function I18xExtract() { await Exclusive(ExtractI18x); }
async function DocumentationDiff() { DocsDiff(); }
async function DocumentationBuild() { await Exclusive(BuildDocs); }
async function NativeBeta() { await Exclusive(PrepareNativeBeta); }
async function TesterPrepare() { await Exclusive(PrepareTesterKit); }
async function NativePublish() { await Exclusive(PublishNativeBeta); }
async function Export() { await Exclusive(ExportPublic); }
async function ExportCheck() { VerifyExport(); }
async function GitPrepare() { await Exclusive(PrepareGit); }
async function GitPublish() { await Exclusive(PublishGit); }
async function PrivatePrepare() { await Exclusive(PreparePrivateGit); }
async function PrivatePublish() { await Exclusive(PublishPrivateGit); }
async function ServerPrepare() { await Exclusive(PrepareServer); }
async function ServerInspect() { ServerStatus(); }
async function ServerPublish() { await Exclusive(PublishServer); }
async function ServerRollback() { await Exclusive(RollbackServer); }
async function LinuxGrid() { await Exclusive(RunLinuxGrid); }

const INFO = 'Info<context="µGroup"/>'.i18xRegister();
const DEVELOPMENT = 'Development<context="µGroup"/>'.i18xRegister();
const MAINTENANCE = 'Maintenance<context="µGroup"/>'.i18xRegister();
const DOCUMENTATION = 'Internationalization and documentation<context="µGroup"/>'.i18xRegister();
const PUBLICATION = 'Publication<context="µGroup"/>'.i18xRegister();

for (const [task, name, group, label, description, writes] of [
    [Info, "info", INFO, 'Project information<context="µDisplayName"/>'.i18xRegister(), 'Show the project purpose, version and important paths.<context="µDescription"/>'.i18xRegister()],
    [Releases, "releases", INFO, 'Release history<context="µDisplayName"/>'.i18xRegister(), 'Show versioned release notes.<context="µDescription"/>'.i18xRegister()],
    [GitStatus, "git:status", INFO, 'Git status<context="µDisplayName"/>'.i18xRegister(), 'Show the working tree and publication target.<context="µDescription"/>'.i18xRegister()],
    [Build, "build", DEVELOPMENT, 'Build project<context="µDisplayName"/>'.i18xRegister(), 'Generate documentation and check the project.<context="µDescription"/>'.i18xRegister(), true],
    [Check, "check", DEVELOPMENT, 'Check project<context="µDisplayName"/>'.i18xRegister(), 'Check syntax, versions, documentation and catalogs.<context="µDescription"/>'.i18xRegister()],
    [Test, "test", DEVELOPMENT, 'Run tests<context="µDisplayName"/>'.i18xRegister(), 'Build and test publication boundaries and local services.<context="µDescription"/>'.i18xRegister(), true],
    [PilotServe, "serve:bolo-pilot", DEVELOPMENT, 'Start Bolo browser pilot<context="µDisplayName"/>'.i18xRegister(), 'Run the local Bolo reference bot with explicit research permission.<context="µDescription"/>'.i18xRegister()],
    [PilotStop, "stop:bolo-pilot", DEVELOPMENT, 'Stop Bolo browser pilot<context="µDisplayName"/>'.i18xRegister(), 'Stop only this local pilot server using its control token.<context="µDescription"/>'.i18xRegister()],
    [Serve, "serve", DEVELOPMENT, 'Start documentation preview<context="µDisplayName"/>'.i18xRegister(), 'Serve the README on a local loopback port until stopped.<context="µDescription"/>'.i18xRegister()],
    [Stop, "stop", DEVELOPMENT, 'Stop documentation preview<context="µDisplayName"/>'.i18xRegister(), 'Stop only this project preview using its control token.<context="µDescription"/>'.i18xRegister()],
    [Dependencies, "check:dependencies", MAINTENANCE, 'Check dependencies<context="µDisplayName"/>'.i18xRegister(), 'Verify installed packages and required tools.<context="µDescription"/>'.i18xRegister()],
    [Clean, "clean", MAINTENANCE, 'Clean generated files<context="µDisplayName"/>'.i18xRegister(), 'Remove only approved generated and temporary outputs.<context="µDescription"/>'.i18xRegister(), true],
    [Backup, "backup:nas", MAINTENANCE, 'Back up to NAS<context="µDisplayName"/>'.i18xRegister(), 'Copy incrementally without deleting extra destination files.<context="µDescription"/>'.i18xRegister(), true],
    [BackupCheck, "backup:check", MAINTENANCE, 'Check NAS backup<context="µDisplayName"/>'.i18xRegister(), 'Preview the incremental NAS backup without copying or deleting files.<context="µDescription"/>'.i18xRegister()],
    [I18xCheck, "i18x:check", DOCUMENTATION, 'Check i18x catalogs<context="µDisplayName"/>'.i18xRegister(), 'Report missing translations and validate placeholders.<context="µDescription"/>'.i18xRegister()],
    [I18xExtract, "i18x:extract", DOCUMENTATION, 'Extract translation report<context="µDisplayName"/>'.i18xRegister(), 'Use the existing i18x parser to write a local report without changing translations.<context="µDescription"/>'.i18xRegister(), true],
    [DocumentationDiff, "docs:diff", DOCUMENTATION, 'Show documentation changes<context="µDisplayName"/>'.i18xRegister(), 'Compare German sources with the last translated baselines.<context="µDescription"/>'.i18xRegister()],
    [DocumentationBuild, "docs:build", DOCUMENTATION, 'Build documentation<context="µDisplayName"/>'.i18xRegister(), 'Assemble the README and convert existing Word language editions.<context="µDescription"/>'.i18xRegister(), true],
    [NativeBeta, "beta:prepare", PUBLICATION, 'Prepare Chrome beta<context="µDisplayName"/>'.i18xRegister(), 'Build the extension ZIP and standalone Windows service without submitting or publishing.<context="µDescription"/>'.i18xRegister(), true],
    [TesterPrepare, "tester:prepare", DEVELOPMENT, 'Prepare external tester packages<context="µDisplayName"/>'.i18xRegister(), 'Prepare separate verified AIGCF and Bolo archives with a local installer; publish nothing.<context="µDescription"/>'.i18xRegister(), true],
    [NativePublish, "beta:publish", PUBLICATION, 'Publish GitHub beta downloads<context="µDisplayName"/>'.i18xRegister(), 'Upload verified beta packages to the published source commit and verify GitHub asset checksums.<context="µDescription"/>'.i18xRegister(), true],
    [Export, "export", PUBLICATION, 'Create public package<context="µDisplayName"/>'.i18xRegister(), 'Export approved files and verify their hashes.<context="µDescription"/>'.i18xRegister(), true],
    [ExportCheck, "export:check", PUBLICATION, 'Verify public package<context="µDisplayName"/>'.i18xRegister(), 'Reject unexpected files and mismatched hashes.<context="µDescription"/>'.i18xRegister()],
    [GitPrepare, "git:prepare", PUBLICATION, 'Prepare Git publication<context="µDisplayName"/>'.i18xRegister(), 'Check the exact repository and public package without staging or pushing.<context="µDescription"/>'.i18xRegister(), true],
    [GitPublish, "git:publish", PUBLICATION, 'Commit and push to GitHub<context="µDisplayName"/>'.i18xRegister(), 'Validate, stage approved files, commit and push to mamekudz/AIGCF main.<context="µDescription"/>'.i18xRegister(), true],
    [PrivatePrepare, "private:prepare", PUBLICATION, 'Prepare internal concepts<context="µDisplayName"/>'.i18xRegister(), 'Copy approved internal documents into the separate private repository for review.<context="µDescription"/>'.i18xRegister(), true],
    [PrivatePublish, "private:publish", PUBLICATION, 'Commit and push internal concepts<context="µDisplayName"/>'.i18xRegister(), 'Verify privacy and commit the reviewed snapshot to the private repository.<context="µDescription"/>'.i18xRegister(), true],
    [ServerPrepare, "server:prepare", PUBLICATION, 'Prepare server publication<context="µDisplayName"/>'.i18xRegister(), 'Validate private configuration and create a local release archive.<context="µDescription"/>'.i18xRegister(), true],
    [ServerInspect, "server:status", PUBLICATION, 'Check server status<context="µDisplayName"/>'.i18xRegister(), 'Read current, previous and pending release identifiers over SSH.<context="µDescription"/>'.i18xRegister()],
    [ServerPublish, "server:publish", PUBLICATION, 'Publish to server<context="µDisplayName"/>'.i18xRegister(), 'Upload, activate and verify a release; restore the previous release on failure.<context="µDescription"/>'.i18xRegister(), true],
    [ServerRollback, "server:rollback", PUBLICATION, 'Roll back server publication<context="µDisplayName"/>'.i18xRegister(), 'Restore and verify the previous server release.<context="µDescription"/>'.i18xRegister(), true],
    [LinuxGrid, "test:linux-grid", DEVELOPMENT, 'Run Linux x64 grid acceptance<context="µDisplayName"/>'.i18xRegister(), 'Install the locked package in WSL Ubuntu and run the grid, browser and optional Bolo process checks.<context="µDescription"/>'.i18xRegister(), true]
]) {
    task.displayName = name;
    task.µGroup = group;
    task.µDisplayName = label;
    task.µDescription = description;
    task.µAutoClose = false;
    if (writes) task.µExecutionConcurrency = false;
}

export { NativeBeta as "beta:prepare", NativePublish as "beta:publish", Info as info, Releases as releases, GitStatus as "git:status", Build as build, Check as check, Test as test, Serve as serve, Stop as stop,
    Dependencies as "check:dependencies", Clean as clean, Backup as "backup:nas", I18xCheck as "i18x:check", I18xExtract as "i18x:extract",
    DocumentationDiff as "docs:diff", DocumentationBuild as "docs:build", Export as "export", ExportCheck as "export:check",
    GitPrepare as "git:prepare", GitPublish as "git:publish", ServerPrepare as "server:prepare", ServerInspect as "server:status",
    ServerPublish as "server:publish", ServerRollback as "server:rollback" };

export { PrivatePrepare as "private:prepare", PrivatePublish as "private:publish" };

export { PilotServe as "serve:bolo-pilot", PilotStop as "stop:bolo-pilot" };
export { BackupCheck as "backup:check" };
export { TesterPrepare as "tester:prepare" };
export { LinuxGrid as "test:linux-grid" };
