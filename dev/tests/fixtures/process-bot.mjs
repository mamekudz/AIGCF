import { createInterface } from "node:readline";
const mode = process.argv[2];
const lines = createInterface({ input: process.stdin });
for await (const line of lines) {
    const request = JSON.parse(line);
    if (mode === "timeout") continue;
    if (mode === "eof") { process.exit(0); }
    let reply = request.type === "hello" ? { ...request, type: "ready" } :
        { type: "action", id: request.id, session: request.session, episode: request.episode,
            action: { ticks: 1, rotate: request.observation.rotate ?? 1 } };
    if (mode === "version") reply.protocol = "unsupported";
    if (request.type === "observe" && mode === "stale") reply.episode = "old";
    if (request.type === "observe" && mode === "session") reply.session = "other";
    if (request.type === "observe" && mode === "invalid") reply.action.rotate = 100;
    if (request.type === "observe" && mode === "crash") process.exit(2);
    if (request.type === "observe" && mode === "late") await new Promise(resolve => setTimeout(resolve, 300));
    const text = JSON.stringify(reply) + "\n";
    if (mode === "oversize") process.stdout.write("x".repeat(1024));
    else if (mode === "fragment") {
        process.stdout.write(text.slice(0, 7));
        await new Promise(resolve => setTimeout(resolve, 5));
        process.stdout.write(text.slice(7));
    } else process.stdout.write(text);
    process.stderr.write("local diagnostic\n");
}
