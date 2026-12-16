import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export const PYTHON_ROOT =
    process.env.AIGCF_PYTHON_SDK_ROOT || fileURLToPath(new URL("../../../python/", import.meta.url));

export function PythonProcess(_url, _mode, _extra = [], _root = PYTHON_ROOT) {
    return spawn(
        process.env.AIGCF_PYTHON || (process.platform === "win32" ? "python" : "python3"),
        ["-B", "-u", fileURLToPath(new URL("python_client.py", import.meta.url)), _url, _mode, ..._extra],
        {
            env: { ...process.env, PYTHONPATH: _root, PYTHONNOUSERSITE: "1", PYTHONUTF8: "1" },
            windowsHide: true,
            stdio: ["pipe", "pipe", "pipe"],
        },
    );
}

export function PythonResult(_child) {
    return new Promise((_resolve, _reject) => {
        let output = "";
        let errors = "";
        _child.stdout.on("data", (_chunk) => (output += _chunk));
        _child.stderr.on("data", (_chunk) => (errors += _chunk));
        _child.on("error", (_error) =>
            _reject(new Error("Python 3.10+ is required; set AIGCF_PYTHON to its executable.", { cause: _error })),
        );
        _child.on("close", (_code) =>
            _code === 0
                ? _resolve({ output, errors })
                : _reject(new Error(errors || "Python exited with code " + _code)),
        );
    });
}
