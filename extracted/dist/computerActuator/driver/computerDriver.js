"use strict";
/**
 * @fileoverview Layer 3 of the computer actuator: the computer surface driver.
 * A surface (the AGY Hub's macOS helper, a future Linux or Windows one)
 * implements these finite host primitives, and the computer action layer
 * (Layer 2) drives it through them. Core methods are required across all
 * surfaces; temporary per-OS gaps fail closed with `NOT_IMPLEMENTED` rather
 * than optional members or silent stubs.
 *
 * Coordinates are global display points with the origin at the top-left of the
 * main display; captures report their pixel size and the display's scale.
 *
 * Confinement is part of every input call, not an optional extra: each input
 * primitive receives the {@link ConfinementPolicy} it must enforce before any
 * event reaches the OS, and a surface that can't enforce it advertises
 * `appConfinementVersion: 0`, which Layer 2 never sends input to.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.HANDLER_CONFINEMENT_VERSION = void 0;
/**
 * App-confinement level this layer forwards (R4): 1 = allowed apps (§9 lock)
 * plus WINDOW_OFF_DISPLAY; 2 = 1 + the browser page policy (R3 minimal) and
 * browser_pages / blocked_host back; 3 = 2 + background actions (bind_app,
 * AX snapshot/actions, window capture), each confined like input. The Hello
 * advertises min(surface, this).
 */
exports.HANDLER_CONFINEMENT_VERSION = 3;
