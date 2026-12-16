import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { generateKeyPairSync, createHash } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { ROOT, Version } from "./core.mjs";
if (!process.env.AIGCF_REFERENCE_ROOT || !process.env.AIGCF_BOLO_ROOT) throw new Error("Set AIGCF_REFERENCE_ROOT and AIGCF_BOLO_ROOT.");
const { dependency } = await import(pathToFileURL(path.join(process.env.AIGCF_REFERENCE_ROOT, "deps.mjs")));
import { EXTENSION_FILES } from "./native-beta.mjs";
import { StopBoloPilot } from "./bolo-pilot.mjs";
import { VerifyNativePublic } from "./verify-native-public.mjs";
const root = ROOT;
const directory = mkdtempSync(root + "/.local/native-browser-");
const key = generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "der" });
const id = [...createHash("sha256").update(key).digest().subarray(0, 16)].flatMap(b => [b >> 4, b & 15]).map(n => String.fromCharCode(97+n)).join("");
const manifest = JSON.parse(readFileSync(root + "/dev/pilots/bolo-native/manifest.json"));
manifest.key = key.toString("base64");
// Only the isolated test fixture pre-grants the loopback document; shipping extension uses toolbar activeTab.
// Only the isolated test extension receives an exact fixture origin for reinjection checks.
manifest.host_permissions = ["https://mamekudz.github.io/Bolo-Orignal-1986/*"];
manifest.content_scripts = [{ matches: ["http://127.0.0.1/*", "https://mamekudz.github.io/Bolo-Orignal-1986/*"], js: ["content.js"] }];
writeFileSync(directory + "/manifest.json", JSON.stringify(manifest));
for (const name of EXTENSION_FILES.filter(name => name !== "manifest.json")) {
    mkdirSync(path.dirname(directory + "/" + name), { recursive: true });
    copyFileSync(root + "/dev/pilots/bolo-native/" + name, directory + "/" + name);
}
const installRoot = path.join(directory, "installed");
const installer = path.join(root, "dist/native-beta", Version(), "service/install.ps1");
const uninstallScript = path.join(directory, "uninstall.ps1");
copyFileSync(installer, uninstallScript);
const testRegistry = "HKCU:\\Software\\AIGCF\\InstallerTests\\browser-" + process.pid;
const install = (action) => execFileSync("powershell.exe", ["-NoProfile", "-File", action === "Uninstall" ? uninstallScript : installer, "-Action", action,
    "-ExtensionId", id, "-InstallRoot", installRoot, "-RegistryKey", testRegistry], { encoding: "utf8", windowsHide: true });
install("Install");
const hostManifest = path.join(installRoot, "host.json");
const registry = String.raw`HKCU\Software\Microsoft\Edge\NativeMessagingHosts\org.aigcf.bolo_pilot`;
let registered = false, context, server;
const reg = (...args) => execFileSync("reg.exe", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
try {
    let exists = false; try { reg("query", registry); exists = true; } catch {}
    assert.equal(exists, false, "Do not overwrite an installed native host.");
    reg("add", registry, "/ve", "/t", "REG_SZ", "/d", hostManifest, "/f"); registered = true;
    assert.equal(existsSync(root + "/.local/bolo-pilot.json"), false);
    server = spawn(process.execPath, ["--input-type=module", "-e", 'import { ServeBoloPilot } from "./dev/tools/bolo-pilot.mjs"; await ServeBoloPilot();'], { cwd: root, env: process.env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    server.stderr.on("data", bytes => process.stderr.write(bytes));
    for (let i=0; i<100 && !existsSync(root + "/.local/bolo-pilot.json"); i++) await new Promise(r=>setTimeout(r,50));
    const url = "http://127.0.0.1:" + JSON.parse(readFileSync(root + "/.local/bolo-pilot.json")).port;
    context = await dependency("playwright").chromium.launchPersistentContext(directory + "/profile", { channel: "msedge", headless: true, ignoreDefaultArgs: ["--disable-extensions"], args: ["--disable-extensions-except=" + directory, "--load-extension=" + directory] });
    const page = await context.newPage();
    page.on("pageerror", error => console.error(error));
    await page.goto(url); await page.waitForFunction(()=>document.querySelector("#status").textContent);
    const snapshot = () => page.evaluate(async () => (await import("/pilot/app.mjs")).Snapshot());
    const wait = async predicate => { for (let i=0;i<150;i++) { const state=await snapshot(); if(predicate(state)) return; await new Promise(r=>setTimeout(r,50)); } throw Error("Timeout: " + JSON.stringify(await snapshot()).slice(0,1200)); };
    await page.selectOption("#transport", "native"); await page.check("#allow"); await page.click("#start");
    await wait(s=>s.metrics.appliedTicks>8);
    console.log("native start", (await snapshot()).metrics);
    await page.click("#pause"); const paused = await snapshot(); assert.equal(paused.control,"paused");
    await page.waitForTimeout(150); assert.equal((await snapshot()).metrics.appliedTicks,paused.metrics.appliedTicks);
    await page.click("#start"); await wait(s=>s.metrics.appliedTicks>paused.metrics.appliedTicks);
    await page.click("#stop"); assert.equal((await snapshot()).control,"stopped");
    await page.locator("canvas").focus(); await page.keyboard.down("ArrowRight");
    await wait(s=>s.lastAction?.dx===8); await page.keyboard.up("ArrowRight");
    console.log("pause, restart, abort, manual takeover passed");
    await page.click("#new"); await page.click("#start"); await page.waitForTimeout(100);
    await page.clock.install(); await page.clock.pauseAt(new Date(Date.now() + 1000));
    const command = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*${id}*' -and $_.CommandLine -like '*bolo-native*host.mjs*' } | Select-Object -ExpandProperty ProcessId`;
    const pids = execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {encoding:"utf8"}).trim().split(/\s+/).filter(Boolean).map(Number);
    assert.equal(pids.length,1); process.kill(pids[0]);
    await wait(s=>s.control==="stopped");
    assert.ok((await snapshot()).error); console.log("native host crash releases control");
    await page.clock.resume();
    await page.click("#start"); await page.waitForTimeout(250);
    await page.uncheck("#allow"); assert.equal((await snapshot()).control,"stopped");
    await page.check("#allow"); await page.click("#start");
    const runningCount = (await snapshot()).metrics.appliedTicks;
    await wait(s=>s.metrics.appliedTicks>runningCount);
    const worker = context.serviceWorkers()[0];
    await worker.evaluate(() => { setTimeout(() => chrome.runtime.reload(), 25); });
    await wait(s=>s.control==="stopped"); assert.ok((await snapshot()).error);
    console.log("extension disconnect releases control");
    await page.selectOption("#transport", "browser"); await page.check("#allow"); const before = (await snapshot()).metrics.appliedTicks;
    await page.click("#start"); await wait(s=>s.metrics.appliedTicks>before);
    console.log("existing browser worker still runs");
    await page.click("#stop");
    await VerifyNativePublic(context, path.resolve(process.env.AIGCF_BOLO_ROOT, "../bolo-1986/docs"), id, directory);
    const plain = await dependency("playwright").chromium.launch({ channel: "msedge", headless: true });
    try {
        const plainPage = await plain.newPage();
        await plainPage.goto(url);
        await plainPage.selectOption("#transport", "native");
        await plainPage.check("#allow");
        await plainPage.click("#start");
        let failed = false;
        for (let attempt = 0; attempt < 100; attempt++) {
            const state = await plainPage.evaluate(async () => (await import("/pilot/app.mjs")).Snapshot());
            if (state.control === "stopped" && state.error === "extension_unavailable") { failed = true; break; }
            await new Promise((_resolve) => setTimeout(_resolve, 50));
        }
        assert.ok(failed, "An unavailable extension must time out and release control.");
        console.log("missing extension times out and releases control");
    } finally { await plain.close(); }
    writeFileSync(root + "/.local/native-browser-result.json",JSON.stringify({passed:true,version:Version(),extensionVersion:manifest.version,id, directory, tests:["native start", "pause", "resume", "abort", "manual takeover", "host crash", "permission revocation", "extension disconnect", "browser fallback", "public adapter", "popup service check", "missing extension"], snapshot:await snapshot()},null,2));
} finally {
    await context?.close();
    if (server) { await StopBoloPilot(); if (server.exitCode === null) await once(server,"exit"); }
    if (registered) reg("delete",registry,"/f");
    install("Uninstall");
}
