import { Challenge, Gate, Contract, PRACTICE } from "aigcf";
import { Rotation, SPEC, DESCRIPTOR } from "./rotation.mjs";

const gate = new Gate(Contract(DESCRIPTOR).registry, { enabled: PRACTICE });
const challenge = new Challenge({ adapter: new Rotation(), gate });
try {
    const { id } = await challenge.dispatch("create", SPEC);
    await challenge.dispatch("step", { id, atTick: 3, inputs: [{ ticks: 1, rotate: 1 }] });
    const replay = await challenge.dispatch("export", { id });
    const verification = await challenge.dispatch("verify", { replay });
    console.log(JSON.stringify({ result: replay.result, verified: verification.valid }, null, 4));
} finally {
    await challenge.close();
}
