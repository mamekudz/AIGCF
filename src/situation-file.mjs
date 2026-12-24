import { open, stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { Invalid, check } from "./validation.mjs";
import { ValidateSituation, SITUATION_LIMITS } from "./situation.mjs";

async function ReadSelectedFile(_path, _maximum, _signal) {
    check(typeof _path === "string" && isAbsolute(_path) && !/^[/\\]{2}/.test(_path) && !/[:]/.test(_path.slice(2)), "invalid_situation_path");
    _signal?.throwIfAborted();
    let file;
    try {
        // Reject directories and special files before opening (e.g. a blocking FIFO).
        check((await stat(_path)).isFile(), "invalid_situation_path");
        file = await open(_path, "r");
        const info = await file.stat();
        check(info.isFile(), "invalid_situation_path");
        check(info.size <= _maximum, "situation_limit");
        const chunks = [];
        let total = 0;
        for (;;) {
            _signal?.throwIfAborted();
            const buffer = Buffer.alloc(Math.min(65536, _maximum + 1 - total));
            const { bytesRead } = await file.read(buffer, 0, buffer.length, null);
            if (!bytesRead) break;
            total += bytesRead;
            check(total <= _maximum, "situation_limit");
            chunks.push(buffer.subarray(0, bytesRead));
        }
        _signal?.throwIfAborted();
        return Buffer.concat(chunks, total);
    } catch (error) {
        if (error instanceof Invalid || _signal?.aborted) throw error;
        throw new Invalid("replay_source_unavailable");
    } finally {
        await file?.close();
    }
}

/** Import explicitly selected local files. No directory search, network, game execution or restore. */
export async function ImportSituationFile(_path, _options = {}) {
    check(_options && typeof _options === "object" && !Array.isArray(_options) && Object.keys(_options).every((_key) => ["replayPath", "signal"].includes(_key)), "invalid_situation");
    const { replayPath: _replayPath, signal: _signal } = _options;
    check(_signal === undefined || _signal instanceof AbortSignal, "invalid_situation");
    const bytes = await ReadSelectedFile(_path, SITUATION_LIMITS.envelopeBytes, _signal);
    const result = ValidateSituation(bytes);
    const kind = result.situation.replay.kind;
    check(kind !== "https", "unsupported_situation_source");
    if (kind === "inline") {
        check(_replayPath === undefined, "unexpected_replay_file");
        return result;
    }
    check(_replayPath !== undefined, "replay_file_required");
    const replayBytes = await ReadSelectedFile(_replayPath, SITUATION_LIMITS.replayBytes, _signal);
    return ValidateSituation(bytes, { replayBytes });
}
