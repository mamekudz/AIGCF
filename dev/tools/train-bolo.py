"""Train a small behavioral-cloning model; evaluate gameplay separately in JavaScript."""
import hashlib
import json
import sys
from pathlib import Path
import numpy as np


def Train(_directory, _classifier=False):
    directory = Path(_directory)
    data = json.loads((directory / "dataset.json").read_text(encoding="utf-8"))
    manifest_digest = hashlib.sha256((directory / "manifest.json").read_bytes()).hexdigest()
    assert manifest_digest == data["manifestDigest"]
    assert data["featureSchema"] in ["bolo-ball-paddle/1", "bolo-obstacles-stall/2", "bolo-counterfactual/3"]
    width = 26 if data["featureSchema"] == "bolo-counterfactual/3" else 21 if data["featureSchema"] == "bolo-obstacles-stall/2" else 8
    assert set(row["family"] for row in data["train"]).isdisjoint(row["family"] for row in data["validation"])
    x = np.asarray([row["features"] for row in data["train"]], dtype=np.float64)
    y = np.asarray([row["target"] for row in data["train"]], dtype=np.float64)
    xv = np.asarray([row["features"] for row in data["validation"]], dtype=np.float64)
    yv = np.asarray([row["target"] for row in data["validation"]], dtype=np.float64)
    assert x.shape[1] == xv.shape[1] == width and y.shape[1] == yv.shape[1] == 2
    assert all(np.isfinite(values).all() for values in [x, y, xv, yv])
    sample_weights = np.asarray([row.get("weight", 1) for row in data["train"]], dtype=np.float64)
    validation_weights = np.asarray([row.get("weight", 1) for row in data["validation"]], dtype=np.float64)
    assert all(np.isfinite(values).all() and (values > 0).all() for values in [sample_weights, validation_weights])
    if _classifier:
        labels = json.loads((directory / "classifier-labels.json").read_text(encoding="utf-8"))
        assert labels["datasetDigest"] == hashlib.sha256((directory / "dataset.json").read_bytes()).hexdigest()
        y = np.eye(12)[labels["train"]]
        yv = np.eye(12)[labels["validation"]]
    rng = np.random.default_rng(20261216)
    widths = [width, 64 if width >= 21 else 32, 64 if width >= 21 else 32, 12 if _classifier else 2]
    weights = [rng.normal(0, np.sqrt(2 / (a + b)), (a, b)) for a, b in zip(widths, widths[1:])]
    biases = [np.zeros(b) for b in widths[1:]]
    params = weights + biases
    first = [np.zeros_like(p) for p in params]
    second = [np.zeros_like(p) for p in params]

    def Forward(_inputs):
        activations = [_inputs]
        for index, (weight, bias) in enumerate(zip(weights, biases)):
            values = activations[-1] @ weight + bias
            activations.append(values if _classifier and index == 2 else np.tanh(values))
        return activations

    def Loss(_inputs, _targets, _weights=None):
        values = Forward(_inputs)[-1]
        if _classifier:
            shifted = values - values.max(axis=1, keepdims=True)
            log_probability = shifted - np.log(np.exp(shifted).sum(axis=1, keepdims=True))
            return float(np.average(-(_targets * log_probability).sum(axis=1), weights=_weights))
        return float(np.average(np.mean((values - _targets) ** 2, axis=1), weights=_weights))

    initial = {"train": Loss(x, y, sample_weights), "validation": Loss(xv, yv, validation_weights)}
    best_loss, best_epoch, best, step = float("inf"), 0, None, 0
    history = []
    checkpoints = []
    for epoch in range(1, 251):
        order = rng.permutation(len(x))
        for offset in range(0, len(x), 128):
            indices = order[offset:offset + 128]
            activations = Forward(x[indices])
            predictions = activations[-1]
            if _classifier:
                predictions = np.exp(predictions - predictions.max(axis=1, keepdims=True))
                predictions /= predictions.sum(axis=1, keepdims=True)
            delta = (predictions - y[indices]) * sample_weights[indices, None] / sample_weights[indices].sum()
            gw, gb = [None] * 3, [None] * 3
            for layer in range(2, -1, -1):
                dz = delta if _classifier and layer == 2 else delta * (1 - activations[layer + 1] ** 2)
                gw[layer] = activations[layer].T @ dz
                gb[layer] = dz.sum(axis=0)
                delta = dz @ weights[layer].T
            step += 1
            for i, gradient in enumerate(gw + gb):
                gradient = np.clip(gradient, -5, 5)
                first[i] = .9 * first[i] + .1 * gradient
                second[i] = .999 * second[i] + .001 * gradient ** 2
                params[i] -= .001 * (first[i] / (1 - .9 ** step)) / (np.sqrt(second[i] / (1 - .999 ** step)) + 1e-8)
        validation = Loss(xv, yv, validation_weights)
        history.append({"epoch": epoch, ("trainLoss" if _classifier else "trainMse"): Loss(x, y, sample_weights), ("validationLoss" if _classifier else "validationMse"): validation})
        if validation < best_loss - 1e-6:
            best_loss, best_epoch, best = validation, epoch, [p.copy() for p in params]
        if width == 26 and epoch in [75, 150, 225]:
            checkpoints.append((epoch, [p.copy() for p in params]))
        if epoch - best_epoch >= 35:
            break
    for parameter, saved in zip(params, best):
        parameter[:] = saved
    assert Loss(x, y, sample_weights) < initial["train"], "Training did not improve the initial model"
    model = {"format": "aigcf-candidate-policy/1" if _classifier else "aigcf-dense-policy/1", "featureSchema": data["featureSchema"],
             "manifestDigest": manifest_digest, "method": "behavioral-cloning", "seed": 20261216, "epoch": best_epoch,
             "layers": [{"weights": w.tolist(), "bias": b.tolist(), "activation": "linear" if _classifier and i == 2 else "tanh"} for i, (w, b) in enumerate(zip(weights, biases))]}
    if _classifier:
        model["baseline"] = json.loads((directory / "collector-model.json").read_text(encoding="utf-8"))
    report = {"lossKind": "weighted-cross-entropy" if _classifier else "weighted-action-MSE","numpy": np.__version__, "python": sys.version.split()[0], "initial": initial,
              "selectedEpoch": best_epoch, "epochs": len(history), "trainExamples": len(x), "validationExamples": len(xv),
              ("trainLoss" if _classifier else "trainMse"): Loss(x, y, sample_weights), ("validationLoss" if _classifier else "validationMse"): Loss(xv, yv, validation_weights), "history": history,
              ("unweightedTrainLoss" if _classifier else "unweightedTrainMse"): Loss(x, y), ("unweightedValidationLoss" if _classifier else "unweightedValidationMse"): Loss(xv, yv),
              "selection": "weighted-validation-loss-only; held-out gameplay not used"}
    probes = data["validation"][::max(1, len(data["validation"]) // 64)][:64]
    predictions = Forward(np.asarray([row["features"] for row in probes]))[-1]
    parity = [{"observation": row["observation"], "prediction": prediction.tolist()} for row, prediction in zip(probes, predictions)]
    for name, value in [("model.json", model), ("training.json", report), ("python-parity.json", parity)]:
        with (directory / name).open("x", encoding="utf-8", newline="\n") as stream:
            json.dump(value, stream, indent=2)
            stream.write("\n")
    for checkpoint_epoch, checkpoint in checkpoints:
        candidate = {**model, "epoch": checkpoint_epoch,
                     "layers": [{"weights": w.tolist(), "bias": b.tolist(), "activation": "linear" if _classifier and i == 2 else "tanh"}
                                for i, (w, b) in enumerate(zip(checkpoint[:3], checkpoint[3:]))]}
        values = np.asarray([row["features"] for row in probes])
        for index, (weight, bias) in enumerate(zip(checkpoint[:3], checkpoint[3:])):
            values = values @ weight + bias
            if not (_classifier and index == 2):
                values = np.tanh(values)
        candidate_parity = [{"observation": row["observation"], "prediction": prediction.tolist()}
                            for row, prediction in zip(probes, values)]
        for suffix, value in [(".json", candidate), (".parity.json", candidate_parity)]:
            with (directory / (f"checkpoint-{checkpoint_epoch:04d}" + suffix)).open("x", encoding="utf-8", newline="\n") as stream:
                json.dump(value, stream, indent=2)
                stream.write("\n")
    print(json.dumps({key: value for key, value in report.items() if key != "history"}))


if __name__ == "__main__":
    Train(sys.argv[1], len(sys.argv) > 2 and sys.argv[2] == "classifier")
