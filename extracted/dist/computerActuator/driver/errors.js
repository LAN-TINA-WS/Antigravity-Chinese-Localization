"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComputerGatedError = exports.ComputerDriverError = void 0;
exports.normalizeConfirmTier = normalizeConfirmTier;
/** A failed driver call. Its message reaches the model as is. */
class ComputerDriverError extends Error {
    constructor(code, message, options) {
        super(message);
        this.code = code;
        this.name = 'ComputerDriverError';
        this.blockedHost = options?.blockedHost;
        this.appId = options?.appId;
        this.reason = options?.reason;
        this.unsupported = options?.unsupported;
        this.foregroundStep = options?.foregroundStep;
    }
}
exports.ComputerDriverError = ComputerDriverError;
/** Normalizes a wire confirmation tier, failing closed to `'hard'`. */
function normalizeConfirmTier(raw) {
    return raw === 'standard' ? 'standard' : 'hard';
}
/**
 * The surface's Layer 1 gate stopped the call (it was sent with `gate`): the
 * op did NOT run. Not a failure the model sees: the actuator parks the op.
 */
class ComputerGatedError extends ComputerDriverError {
    constructor(gated) {
        super('ACTION_FAILED', "ACTION_FAILED: the op needs the user's confirmation", {
            appId: gated.bundleId || undefined,
        });
        this.gated = gated;
        this.name = 'ComputerGatedError';
    }
}
exports.ComputerGatedError = ComputerGatedError;
