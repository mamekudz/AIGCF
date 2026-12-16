import { steer } from "/reference/bot.mjs";
import { validateValue } from "/src/gate.mjs";
import { OBSERVATION_SCHEMA, ValidateAction } from "./profile.mjs";

self.onmessage = (_event) => {
    const { id, generation, observation } = _event.data;
    try {
        validateValue(observation, OBSERVATION_SCHEMA);
        const action = steer({ tick: observation.tick, research: { ball: observation.ball, paddle: observation.paddle } });
        ValidateAction(action);
        self.postMessage({ id, generation, action });
    } catch { self.postMessage({ id, generation, error: "invalid_agent_message" }); }
};
