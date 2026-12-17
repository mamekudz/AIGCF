import { fileURLToPath, pathToFileURL } from "node:url";

// Installed beside AIGCF/ and Bolo/. Reuse the existing CLI and its signal handling.
process.env.AIGCF_BOLO_ROOT = fileURLToPath(new URL("./Bolo/ai-challenge", import.meta.url));
process.argv[1] = fileURLToPath(new URL("./AIGCF/dev/tools/bolo-reference.mjs", import.meta.url));
await import(pathToFileURL(process.argv[1]));
