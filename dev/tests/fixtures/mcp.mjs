import { Contract, Proxy, Stdio } from "../../../src/index.mjs";
import { DESCRIPTOR } from "./rotation.mjs";

const { api, registry, tools } = Contract(DESCRIPTOR);
await Stdio({
    challenge: Proxy(Number(process.env.AIGCF_TEST_PORT)),
    prefix: DESCRIPTOR.prefix,
    tools,
    resources: [
        { uri: "rotation://commands", name: "Commands", mimeType: "application/json", text: JSON.stringify(registry) },
        { uri: "rotation://api", name: "OpenAPI", mimeType: "application/json", text: JSON.stringify(api) },
    ],
    prompts: [{ name: "practice", description: "Record every attempt and export the replay before closing." }],
});
