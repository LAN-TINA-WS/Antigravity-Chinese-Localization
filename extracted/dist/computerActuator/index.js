"use strict";
/**
 * @fileoverview The computer action layer (Layer 2): register a computer
 * surface as the `computer` actuator. See registerComputerActuator.ts.
 * Hosts get registerComputerActuator and plain types only; the handler class
 * (its mutable state, execute()) stays inside the package.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isBackgroundOnlyApp = exports.hostOsFromVersion = exports.classifyIntentKeyCombo = exports.WINDOWS_BG_KEY_ALLOWLIST = exports.DARWIN_XCODE_BG_KEY_ALLOWLIST = exports.DARWIN_BG_KEY_ALLOWLIST = exports.parseAxTree = exports.normalizeIntentModifier = exports.normalizeAxRole = exports.createIntentFacade = exports.SELECTION_ROLES = exports.INTENT_RPC_METHODS = exports.INTENT_FACADE_BUNDLE = exports.INTENT_CONTRACT_VERSION = exports.FOCUS_CLICK_ROLES = exports.CANONICAL_ROLE_MAP = exports.ScriptJailRunner = exports.MAX_SCRIPT_JAIL_VALUE_BYTES = exports.DEFAULT_SCRIPT_JAIL_ERROR_CODES = exports.ScriptRunner = exports.registerComputerActuator = exports.OccludedFreezePolicy = exports.evaluateOccludedFreezeEscalation = exports.E1_LATCH_TTL_MS = exports.agentColorIndex = exports.HANDLER_CONFINEMENT_VERSION = exports.FOREGROUND_CONFINEMENT_VERSION = exports.COMPUTER_ACTUATOR_TYPE_VERSION = exports.COMPUTER_ACTUATOR_TYPE = exports.BACKGROUND_CONFINEMENT_VERSION = exports.AGENT_COLOR_COUNT = void 0;
var computerOps_1 = require("./computerOps");
Object.defineProperty(exports, "AGENT_COLOR_COUNT", { enumerable: true, get: function () { return computerOps_1.AGENT_COLOR_COUNT; } });
Object.defineProperty(exports, "BACKGROUND_CONFINEMENT_VERSION", { enumerable: true, get: function () { return computerOps_1.BACKGROUND_CONFINEMENT_VERSION; } });
Object.defineProperty(exports, "COMPUTER_ACTUATOR_TYPE", { enumerable: true, get: function () { return computerOps_1.COMPUTER_ACTUATOR_TYPE; } });
Object.defineProperty(exports, "COMPUTER_ACTUATOR_TYPE_VERSION", { enumerable: true, get: function () { return computerOps_1.COMPUTER_ACTUATOR_TYPE_VERSION; } });
Object.defineProperty(exports, "FOREGROUND_CONFINEMENT_VERSION", { enumerable: true, get: function () { return computerOps_1.FOREGROUND_CONFINEMENT_VERSION; } });
Object.defineProperty(exports, "HANDLER_CONFINEMENT_VERSION", { enumerable: true, get: function () { return computerOps_1.HANDLER_CONFINEMENT_VERSION; } });
Object.defineProperty(exports, "agentColorIndex", { enumerable: true, get: function () { return computerOps_1.agentColorIndex; } });
var occludedFreezePolicy_1 = require("./occludedFreezePolicy");
Object.defineProperty(exports, "E1_LATCH_TTL_MS", { enumerable: true, get: function () { return occludedFreezePolicy_1.E1_LATCH_TTL_MS; } });
Object.defineProperty(exports, "evaluateOccludedFreezeEscalation", { enumerable: true, get: function () { return occludedFreezePolicy_1.evaluateOccludedFreezeEscalation; } });
Object.defineProperty(exports, "OccludedFreezePolicy", { enumerable: true, get: function () { return occludedFreezePolicy_1.OccludedFreezePolicy; } });
var registerComputerActuator_1 = require("./registerComputerActuator");
Object.defineProperty(exports, "registerComputerActuator", { enumerable: true, get: function () { return registerComputerActuator_1.registerComputerActuator; } });
var scriptRunner_1 = require("./scriptRunner");
Object.defineProperty(exports, "ScriptRunner", { enumerable: true, get: function () { return scriptRunner_1.ScriptRunner; } });
var scriptJailRunner_1 = require("./scriptJailRunner");
Object.defineProperty(exports, "DEFAULT_SCRIPT_JAIL_ERROR_CODES", { enumerable: true, get: function () { return scriptJailRunner_1.DEFAULT_SCRIPT_JAIL_ERROR_CODES; } });
Object.defineProperty(exports, "MAX_SCRIPT_JAIL_VALUE_BYTES", { enumerable: true, get: function () { return scriptJailRunner_1.MAX_SCRIPT_JAIL_VALUE_BYTES; } });
Object.defineProperty(exports, "ScriptJailRunner", { enumerable: true, get: function () { return scriptJailRunner_1.ScriptJailRunner; } });
var intentFacade_1 = require("./intentFacade");
Object.defineProperty(exports, "CANONICAL_ROLE_MAP", { enumerable: true, get: function () { return intentFacade_1.CANONICAL_ROLE_MAP; } });
Object.defineProperty(exports, "FOCUS_CLICK_ROLES", { enumerable: true, get: function () { return intentFacade_1.FOCUS_CLICK_ROLES; } });
Object.defineProperty(exports, "INTENT_CONTRACT_VERSION", { enumerable: true, get: function () { return intentFacade_1.INTENT_CONTRACT_VERSION; } });
Object.defineProperty(exports, "INTENT_FACADE_BUNDLE", { enumerable: true, get: function () { return intentFacade_1.INTENT_FACADE_BUNDLE; } });
Object.defineProperty(exports, "INTENT_RPC_METHODS", { enumerable: true, get: function () { return intentFacade_1.INTENT_RPC_METHODS; } });
Object.defineProperty(exports, "SELECTION_ROLES", { enumerable: true, get: function () { return intentFacade_1.SELECTION_ROLES; } });
Object.defineProperty(exports, "createIntentFacade", { enumerable: true, get: function () { return intentFacade_1.createIntentFacade; } });
Object.defineProperty(exports, "normalizeAxRole", { enumerable: true, get: function () { return intentFacade_1.normalizeAxRole; } });
Object.defineProperty(exports, "normalizeIntentModifier", { enumerable: true, get: function () { return intentFacade_1.normalizeIntentModifier; } });
Object.defineProperty(exports, "parseAxTree", { enumerable: true, get: function () { return intentFacade_1.parseAxTree; } });
var intentMediator_1 = require("./intentMediator");
Object.defineProperty(exports, "DARWIN_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentMediator_1.DARWIN_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "DARWIN_XCODE_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentMediator_1.DARWIN_XCODE_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "WINDOWS_BG_KEY_ALLOWLIST", { enumerable: true, get: function () { return intentMediator_1.WINDOWS_BG_KEY_ALLOWLIST; } });
Object.defineProperty(exports, "classifyIntentKeyCombo", { enumerable: true, get: function () { return intentMediator_1.classifyIntentKeyCombo; } });
Object.defineProperty(exports, "hostOsFromVersion", { enumerable: true, get: function () { return intentMediator_1.hostOsFromVersion; } });
Object.defineProperty(exports, "isBackgroundOnlyApp", { enumerable: true, get: function () { return intentMediator_1.isBackgroundOnlyApp; } });
