"use strict";
/**
 * @fileoverview The computer surface driver (Layer 3). See computerDriver.ts.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeConfirmTier = exports.ComputerGatedError = exports.ComputerDriverError = exports.HANDLER_CONFINEMENT_VERSION = exports.supportsBackground = void 0;
var backgroundDriver_1 = require("./backgroundDriver");
Object.defineProperty(exports, "supportsBackground", { enumerable: true, get: function () { return backgroundDriver_1.supportsBackground; } });
var computerDriver_1 = require("./computerDriver");
Object.defineProperty(exports, "HANDLER_CONFINEMENT_VERSION", { enumerable: true, get: function () { return computerDriver_1.HANDLER_CONFINEMENT_VERSION; } });
var errors_1 = require("./errors");
Object.defineProperty(exports, "ComputerDriverError", { enumerable: true, get: function () { return errors_1.ComputerDriverError; } });
Object.defineProperty(exports, "ComputerGatedError", { enumerable: true, get: function () { return errors_1.ComputerGatedError; } });
Object.defineProperty(exports, "normalizeConfirmTier", { enumerable: true, get: function () { return errors_1.normalizeConfirmTier; } });
