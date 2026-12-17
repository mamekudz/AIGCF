import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { GAME_PROFILE_SCHEMA, CAPABILITY_SCHEMA, REQUIREMENTS_SCHEMA } from "../../src/game-profile.mjs";
import { GRID_PROFILE, GRID_CONFORMANCE } from "../../examples/grid.mjs";
const FILES = {
    "game-profile.schema.json": { $schema: "https://json-schema.org/draft/2020-12/schema", ...GAME_PROFILE_SCHEMA },
    "capabilities.schema.json": { $schema: "https://json-schema.org/draft/2020-12/schema", ...CAPABILITY_SCHEMA },
    "requirements.schema.json": { $schema: "https://json-schema.org/draft/2020-12/schema", ...REQUIREMENTS_SCHEMA },
    "grid-navigation.profile.json": GRID_PROFILE,
    "grid-conformance.json": GRID_CONFORMANCE,
};
export function BuildGameSchemas() {
    mkdirSync(new URL("../../schemas/", import.meta.url), { recursive: true });
    for (const [file, value] of Object.entries(FILES)) writeFileSync(new URL(`../../schemas/${file}`, import.meta.url), JSON.stringify(value, null, 4) + "\n");
}
export function CheckGameSchemas() {
    for (const [file, value] of Object.entries(FILES)) {
        if (readFileSync(new URL(`../../schemas/${file}`, import.meta.url), "utf8") !== JSON.stringify(value, null, 4) + "\n") throw new Error("game_schema_output_differs");
    }
}
