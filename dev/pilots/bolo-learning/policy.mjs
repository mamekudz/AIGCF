import { CandidateActions } from "./observation.mjs";
export const PHYSICS_SCHEMA = "bolo-counterfactual/3";
export const RECOVERY_SCHEMA = "bolo-obstacles-stall/2";
export const FEATURE_SCHEMA = "bolo-ball-paddle/1";

export function Features(_observation, _schema = FEATURE_SCHEMA) {
    const { ball, paddle } = _observation.research;
    const features = [ball.x / 640, ball.y / 400, paddle.x / 640, paddle.y / 400,
        ball.vx / 16, ball.vy / 16, (ball.x - paddle.x) / 80, (ball.y - paddle.y) / 80];
    if ((_schema === RECOVERY_SCHEMA || _schema === PHYSICS_SCHEMA)) {
        const { clearance, stall } = _observation.research;
        if (!Array.isArray(clearance) || clearance.length !== 8) throw new Error("invalid_clearance");
        features.push(Math.sin((_observation.tick + 58) / 10), _observation.tick % 48 < 24 ? -1 : 1,
            ...clearance.map((_distance) => _distance / 96), Math.min(stall.ballStillTicks / 32, 2),
            Math.min(stall.noProgressTicks / 128, 2), Number(stall.blocked));
        if (_schema === PHYSICS_SCHEMA) {
            const motion = _observation.research.motion;
            features.push(motion.vx / 16, motion.vy / 16, motion.friction, motion.gravityX, motion.gravityY);
        }
    } else if (_schema !== FEATURE_SCHEMA) throw new Error("invalid_feature_schema");
    if (!features.every(Number.isFinite)) throw new Error("invalid_model_observation");
    return features;
}

// Small, explicit dense-network inference. No Node, DOM, GPU or training dependency.
export function CreatePolicy(_model) {
    const classifier = _model?.format === "aigcf-candidate-policy/1";
    if (classifier && (_model.featureSchema !== PHYSICS_SCHEMA || _model.baseline?.format !== "aigcf-dense-policy/1")) throw new Error("invalid_classifier");
    if (!classifier && _model?.format !== "aigcf-dense-policy/1" || ![FEATURE_SCHEMA, RECOVERY_SCHEMA, PHYSICS_SCHEMA].includes(_model.featureSchema)
        || !Array.isArray(_model.layers) || _model.layers.length !== 3) throw new Error("invalid_model");
    let width = _model.featureSchema === PHYSICS_SCHEMA ? 26 : _model.featureSchema === RECOVERY_SCHEMA ? 21 : 8;
    const layers = structuredClone(_model.layers);
    for (const [index, layer] of layers.entries()) {
        if (layer.activation !== (classifier && index === 2 ? "linear" : "tanh") || !Array.isArray(layer.bias) || !layer.bias.length || layer.bias.length > 64
            || !layer.bias.every(Number.isFinite) || layer.weights?.length !== width
            || !layer.weights.every((_row) => Array.isArray(_row) && _row.length === layer.bias.length && _row.every(Number.isFinite))) {
            throw new Error("invalid_model_layer");
        }
        width = layer.bias.length;
    }
    if (width !== (classifier ? 12 : 2)) throw new Error("invalid_model_output");
    function Predict(_observation) {
        let values = Features(_observation, _model.featureSchema);
        for (const layer of layers) values = layer.bias.map((_bias, _output) => {
            let sum = _bias;
            for (let input = 0; input < values.length; input++) sum += values[input] * layer.weights[input][_output];
            return layer.activation === "linear" ? sum : Math.tanh(sum);
        });
        return values;
    }
    const baseline = classifier ? CreatePolicy(_model.baseline) : null;
    return { Predict, Action(_observation) {
        if (classifier) {
            const values = Predict(_observation);
            let index = 0;
            for (let i = 1; i < values.length; i++) if (values[i] > values[index]) index = i;
            return CandidateActions(_observation, baseline.Action(_observation))[index];
        }
        const [dx, dy] = Predict(_observation).map((_value) => Math.max(-16, Math.min(16, Math.round(_value * 16))) || 0);
        return { ticks: 4, dx, dy };
    } };
}
