import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { ProposeInputProfile } from "../../src/input-limits.mjs";

const file = process.argv[2];
if (!file || process.argv.length !== 3) throw new Error("Usage: node dev/tools/input-profile.mjs <normalized-replay.json>");
const bytes = readFileSync(file);
if (bytes.length > 32 * 1024 * 1024) throw new Error("input_recording_too_large");
const proposal = ProposeInputProfile(JSON.parse(bytes));
console.log(JSON.stringify({ ...proposal, sourceSha256: createHash("sha256").update(bytes).digest("hex") }, null, 2));
