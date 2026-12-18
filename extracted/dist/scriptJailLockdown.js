"use strict";
/**
 * Opt-in global/intrinsic lockdown helpers for `src/scriptJail.ts` dedicated
 * Workers, mirroring `agent_ui_toolkit`'s `scriptWorker.ts`.
 *
 * Kept pure (no Electron or Node imports) and exported as a raw JS snippet for
 * the Worker realm so bundler/coverage transforms never inject free helper
 * references into `Function.prototype.toString()`.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOCKDOWN_WORKER_GLOBAL_JS = exports.SHADOWED_SCRIPT_JAIL_GLOBALS = exports.ALLOWED_SCRIPT_JAIL_WORKER_GLOBALS = exports.SCRIPT_JAIL_LOCKDOWN_CSP = void 0;
/**
 * Content Security Policy injected via `<meta http-equiv="Content-Security-Policy">`
 * into the jail's `about:blank` `<head>` before `new Worker(blobUrl)` when
 * `lockdownGlobals` is enabled. The `blob:` Worker inherits this policy:
 * `(0, eval)` (Stage 1 facade) and `new AsyncFunction` (Stage 2 script) remain
 * permitted via `'unsafe-eval'`, while dynamic `import('data:...')`,
 * `import('blob:...')`, and all network/subresource loads are blocked by the
 * engine without a fragile host-side JS lexical scanner. (`import.meta` is
 * already a native `SyntaxError` inside classic `AsyncFunction` bodies.)
 */
exports.SCRIPT_JAIL_LOCKDOWN_CSP = "default-src 'none'; script-src 'unsafe-eval'; worker-src blob:; connect-src 'none'";
/**
 * Explicit allowlist of standard ECMAScript intrinsics and safe utility globals
 * permitted on `globalThis` when `lockdownGlobals` is enabled.
 * Intentionally omits `eval`, `WebAssembly`, `SharedArrayBuffer`, `Atomics`,
 * `WeakRef`, `FinalizationRegistry`, `console` (passed as a frozen no-op
 * parameter), and all network/storage/worker/DOM/Electron/Node globals.
 */
exports.ALLOWED_SCRIPT_JAIL_WORKER_GLOBALS = 'globalThis Infinity NaN undefined decodeURI decodeURIComponent encodeURI encodeURIComponent escape unescape isFinite isNaN parseFloat parseInt Object Function Boolean Symbol Error AggregateError EvalError RangeError ReferenceError SyntaxError TypeError URIError Number BigInt Math Date String RegExp Array Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float16Array Float32Array Float64Array BigInt64Array BigUint64Array Map Set WeakMap WeakSet ArrayBuffer DataView JSON Iterator Promise Proxy Reflect Intl setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone atob btoa URL URLSearchParams TextEncoder TextDecoder'.split(' ');
/**
 * Ambient browser, worker, Electron, and Node names pinned as non-writable,
 * non-configurable `undefined` own properties on `globalThis` under
 * `lockdownGlobals` (rather than `AsyncFunction` parameters, so scripts may
 * still write `const window = ...` or `const document = ...` as on macOS
 * `Bootstrap.swift`).
 */
exports.SHADOWED_SCRIPT_JAIL_GLOBALS = 'window self document location navigator localStorage sessionStorage indexedDB caches cookieStore fetch XMLHttpRequest WebSocket EventSource BroadcastChannel WebTransport Worker SharedWorker ServiceWorker importScripts WebAssembly builtinBrowserHost electronAPI electronNative process require module exports global'.split(' ');
/**
 * Self-contained JS expression evaluating to
 * `(targetGlobal, allowedList, shadowedList) => void` for execution inside the
 * isolated `DedicatedWorkerGlobalScope`.
 */
exports.LOCKDOWN_WORKER_GLOBAL_JS = String.raw `(function lockdownWorkerGlobal(targetGlobal, allowedList, shadowedList) {
  'use strict';
  const allowed = new Set(allowedList);
  const OrigTypeError = TypeError;
  const bindableSafeWorkerGlobals =
    'setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone atob btoa'.split(' ');

  for (const sg of bindableSafeWorkerGlobals) {
    if (!allowed.has(sg)) continue;
    const fn = Reflect.get(targetGlobal, sg);
    if (typeof fn === 'function') {
      const boundFn = fn.bind(targetGlobal);
      const isTimer = sg === 'setTimeout' || sg === 'setInterval';
      const valueFn = isTimer
        ? (handler, ...rest) => {
            if (typeof handler !== 'function') {
              throw new OrigTypeError('Dynamic code evaluation is disabled in isolated script worker');
            }
            return boundFn(handler, ...rest);
          }
        : boundFn;
      let defined = Reflect.defineProperty(targetGlobal, sg, {
        value: valueFn,
        writable: false,
        configurable: false,
        enumerable: false,
      });
      if (!defined && isTimer) {
        const existing = Object.getOwnPropertyDescriptor(targetGlobal, sg);
        if (existing && existing.writable === true) {
          defined = Reflect.defineProperty(targetGlobal, sg, {
            value: valueFn,
            writable: false,
          });
        }
        if (!defined || Reflect.get(targetGlobal, sg) !== valueFn) {
          throw new Error('Worker environment lockdown failed: timer "' + sg + '" could not be wrapped');
        }
      }
    }
  }

  const neutralizeKey = (obj, key) => {
    Reflect.deleteProperty(obj, key);
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      Reflect.defineProperty(obj, key, {
        value: undefined,
        writable: false,
        configurable: false,
      });
    }
  };

  const scrubObject = (obj, skipAllowed) => {
    for (const prop of Object.getOwnPropertyNames(obj)) {
      if (!skipAllowed || !allowed.has(prop)) {
        neutralizeKey(obj, prop);
      }
    }
    for (const sym of Object.getOwnPropertySymbols(obj)) {
      neutralizeKey(obj, sym);
    }
  };

  let proto = Object.getPrototypeOf(targetGlobal);
  while (proto && proto !== Object.prototype) {
    scrubObject(proto, false);
    proto = Object.getPrototypeOf(proto);
  }

  Reflect.setPrototypeOf(targetGlobal, Object.prototype);
  scrubObject(targetGlobal, true);

  // Pin ambient names as non-writable, non-configurable undefined on globalThis
  // so bare reads return undefined (even if Object.prototype is mutated) while
  // user scripts can still declare local const/let/var bindings with those names.
  if (Array.isArray(shadowedList)) {
    for (const name of shadowedList) {
      if (allowed.has(name)) continue;
      const desc = Object.getOwnPropertyDescriptor(targetGlobal, name);
      if (
        desc &&
        !desc.get &&
        !desc.set &&
        desc.value === undefined &&
        desc.writable === false &&
        desc.configurable === false
      ) {
        continue;
      }
      const nextDesc =
        desc && !desc.configurable
          ? {value: undefined, writable: false, configurable: false}
          : {value: undefined, writable: false, configurable: false, enumerable: false};
      if (!Reflect.defineProperty(targetGlobal, name, nextDesc)) {
        throw new Error('Worker environment lockdown failed: global "' + name + '" could not be shadowed');
      }
    }
  }

  const isNeutralizedDescriptor = (desc) => {
    if (!desc) return true;
    if (typeof desc.get === 'function' || typeof desc.set === 'function') {
      return false;
    }
    if (desc.value === undefined) return true;
    return (
      typeof desc.value === 'number' &&
      desc.configurable === false &&
      desc.writable === false
    );
  };

  // Strip Blob-URL static methods off allowlisted URL so scripts cannot mint object URLs.
  const urlCtor = allowed.has('URL') ? Reflect.get(targetGlobal, 'URL') : undefined;
  if (typeof urlCtor === 'function' || (typeof urlCtor === 'object' && urlCtor !== null)) {
    for (const blobMethod of ['createObjectURL', 'revokeObjectURL']) {
      neutralizeKey(urlCtor, blobMethod);
      if (Reflect.get(urlCtor, blobMethod) !== undefined) {
        Reflect.defineProperty(urlCtor, blobMethod, {
          value: undefined,
          writable: false,
          configurable: false,
        });
      }
      if (
        !isNeutralizedDescriptor(Object.getOwnPropertyDescriptor(urlCtor, blobMethod)) ||
        Reflect.get(urlCtor, blobMethod) !== undefined
      ) {
        throw new Error('Worker environment lockdown failed: URL.' + blobMethod + ' could not be neutralized');
      }
    }
  }

  const verifyObject = (obj, skipAllowed, propLabel, symLabel) => {
    for (const prop of Object.getOwnPropertyNames(obj)) {
      if (skipAllowed && allowed.has(prop)) continue;
      if (!isNeutralizedDescriptor(Object.getOwnPropertyDescriptor(obj, prop))) {
        throw new Error('Worker environment lockdown failed: ' + propLabel + ' "' + prop + '" could not be neutralized');
      }
    }
    for (const sym of Object.getOwnPropertySymbols(obj)) {
      if (!isNeutralizedDescriptor(Object.getOwnPropertyDescriptor(obj, sym))) {
        throw new Error('Worker environment lockdown failed: ' + symLabel + ' "' + String(sym) + '" could not be neutralized');
      }
    }
  };

  let checkProto = Object.getPrototypeOf(targetGlobal);
  while (checkProto && checkProto !== Object.prototype) {
    verifyObject(checkProto, false, 'prototype property', 'prototype symbol');
    checkProto = Object.getPrototypeOf(checkProto);
  }
  verifyObject(targetGlobal, true, 'unexpected global', 'unexpected symbol global');
})`;
