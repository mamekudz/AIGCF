const element = (_id) => document.getElementById(_id);
let unity, current;
window.addEventListener("aigcf-grid-state", (_event) => {
    current = JSON.parse(_event.detail);
    element("status").textContent = current.status;
    element("result").textContent = JSON.stringify({ observation: current.observation, result: current.result });
    for (const id of ["step", "run", "reset", "replay"]) element(id).disabled = !current.ready || current.busy || ["step", "run"].includes(id) && current.result.success;
    element("connect").disabled = !unity || current.busy;
});
try {
    const config = await (await fetch("/config.json")).json();
    const script = document.createElement("script"); script.src = config.loader;
    const loaded = new Promise((_resolve, _reject) => { script.onload = _resolve; script.onerror = _reject; });
    document.head.append(script); await loaded;
    unity = await window.createUnityInstance(element("unity-canvas"), {
        dataUrl: config.data, frameworkUrl: config.framework, codeUrl: config.wasm,
        companyName: "AIGCF", productName: "Grid reference", productVersion: config.version
    });
    element("connect").disabled = false; element("stop").disabled = false;
    element("connect").onclick = () => {
        const ticket = element("ticket").value; element("ticket").value = "";
        unity.SendMessage("AIGCF Grid", "BrowserConnect", JSON.stringify({ url: config.url, ticket }));
    };
    for (const operation of ["step", "run", "reset", "replay", "stop"]) element(operation).onclick = () => unity.SendMessage("AIGCF Grid", "BrowserControl", operation);
    window.addEventListener("pagehide", () => { unity.SendMessage("AIGCF Grid", "BrowserControl", "stop"); });
} catch { element("status").textContent = "Unity could not start. Check the local build and browser WebGL support."; }
