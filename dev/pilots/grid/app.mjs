import { BrowserConnection } from "/src/browser-connection.mjs";
import { GridReference } from "/examples/grid.mjs";
const $ = (_id) => document.getElementById(_id);
const game = new GridReference();
let client, busy = false;
function Paint() {
    $("board").textContent = Array.from({ length: 5 }, (_unused, _y) => Array.from({ length: 5 }, (_item, _x) =>
        game.position[0] === _x && game.position[1] === _y ? "O" : _x === 4 && _y === 4 ? "X" : ".").join(" ")).join("\n");
    const ready = client?.state === "ready";
    $("connect").disabled = !!ready || busy;
    $("run").disabled = !ready || busy || game.done;
    $("reset").disabled = !ready || busy;
    $("stop").disabled = !client || client.state === "stopped";
}
function Stop() { client?.Stop(); $("ticket").value = ""; $("status").textContent = "Disconnected"; Paint(); }
$("connect").onclick = async () => {
    busy = true; Paint();
    try {
        const { url } = await (await fetch("/config.json")).json();
        client = new BrowserConnection({ url, ticket: $("ticket").value, onState: () => { $("status").textContent = "Disconnected"; Paint(); } }); $("ticket").value = "";
        await client.Open(); game.Reset(); $("status").textContent = "Connected to the approved Python agent";
    } catch { Stop(); $("status").textContent = "Connection refused or expired. Request a new local ticket."; }
    finally { busy = false; Paint(); }
};
$("run").onclick = async () => {
    busy = true; Paint();
    try {
        while (!game.done && client.state === "ready") {
            const action = await client.Request(game.Observe(), game.tick);
            if (client.state !== "ready") break;
            game.Apply(action); Paint();
            await new Promise((_resolve) => setTimeout(_resolve, 120));
        }
        $("status").textContent = game.Result().success ? `Solved in ${game.tick} steps` : "Stopped";
    } catch { Stop(); }
    finally { busy = false; Paint(); }
};
$("reset").onclick = async () => {
    busy = true; Paint();
    try { await client.Reset(); game.Reset(); $("status").textContent = "New episode ready"; }
    catch { Stop(); }
    finally { busy = false; Paint(); }
};
$("stop").onclick = Stop;
window.addEventListener("pagehide", Stop);
Paint();
