import { CreatePolicy } from "./policy.mjs";

let policy;
self.onmessage = (_event) => {
    const message = _event.data;
    try {
        if (message.type === "initialize") { policy = CreatePolicy(message.model); return; }
        if (!policy) throw new Error("model_not_initialized");
        const started = performance.now();
        const action = policy.Action(message.observation);
        self.postMessage({ id: message.id, generation: message.generation, action,
            inferenceMs: performance.now() - started });
    } catch (_error) {
        if (message.type === "initialize") { policy = null; return; }
        self.postMessage({ id: message.id, generation: message.generation, error: _error.message });
    }
};
