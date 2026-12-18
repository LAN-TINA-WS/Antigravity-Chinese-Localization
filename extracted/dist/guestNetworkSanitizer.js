"use strict";
/**
 * Credential, Identity Provider (IdP) / corporate SSO, Same-Origin Policy
 * (SOP), and untrusted-content boundary sanitizers for guest network capture.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_URL_CHARS = exports.MAX_HEADER_VALUE_CHARS = exports.MAX_HEADERS_PER_MESSAGE = exports.MAX_RESPONSE_BODY_PREVIEW_CHARS = void 0;
exports.sanitizeUntrustedNetworkText = sanitizeUntrustedNetworkText;
exports.extractHttpOrigin = extractHttpOrigin;
exports.isProtectedNetworkUrl = isProtectedNetworkUrl;
exports.isCrossOriginSensitiveGoogleUrl = isCrossOriginSensitiveGoogleUrl;
exports.sanitizeNetworkUrl = sanitizeNetworkUrl;
exports.isSensitiveHeaderName = isSensitiveHeaderName;
exports.scrubNetworkHeaders = scrubNetworkHeaders;
exports.normalizeResourceType = normalizeResourceType;
exports.isSafeTextualMime = isSafeTextualMime;
exports.canCaptureCrossOriginDetails = canCaptureCrossOriginDetails;
const guestFramePolicy_1 = require("./guestFramePolicy");
exports.MAX_RESPONSE_BODY_PREVIEW_CHARS = 2048;
exports.MAX_HEADERS_PER_MESSAGE = 32;
exports.MAX_HEADER_VALUE_CHARS = 256;
exports.MAX_URL_CHARS = 1024;
const PROTECTED_EXACT_OR_SUBDOMAIN_HOSTS = [
    'accounts.google.com',
    'myaccount.google.com',
    'accounts.youtube.com',
    'gds.google.com',
    'login.google.com',
    'login.corp.google.com',
    'sso.google.com',
    'websso.corp.google.com',
    'uberproxy.corp.google.com',
    'uberproxy-pen-redirect.corp.google.com',
    'login.microsoftonline.com',
    'login.live.com',
    'appleid.apple.com',
    'mainsail.exceedlms.com',
    'metadata.google.internal',
    'metadata.goog',
    ...guestFramePolicy_1.PROTECTED_PASSWORD_MANAGER_HOSTS,
];
/** OAuth token endpoints, as `host` plus an optional path prefix. */
const PROTECTED_OAUTH_TOKEN_ENDPOINTS = [
    ['oauth2.googleapis.com', ''],
    ['securetoken.googleapis.com', ''],
    ['identitytoolkit.googleapis.com', ''],
    ['sts.googleapis.com', ''],
    // `normalizeHost` drops a leading `www.`.
    ['googleapis.com', '/oauth2/'],
    ['github.com', '/login/oauth/'],
    ['gitlab.com', '/oauth/'],
    ['bitbucket.org', '/site/oauth2/'],
    ['graph.facebook.com', '/oauth/'],
    ['api.twitter.com', '/oauth'],
    ['api.x.com', '/oauth'],
    ['slack.com', '/api/oauth.'],
    ['api.dropboxapi.com', '/oauth2/'],
    ['api.amazon.com', '/auth/o2/'],
];
const PROTECTED_WILDCARD_SUFFIXES = [
    '.okta.com',
    '.oktapreview.com',
    '.okta-emea.com',
    '.auth0.com',
];
const PROTECTED_IDP_PUBLIC_HOSTS = [
    'developer.okta.com',
    'docs.okta.com',
    'help.okta.com',
    'support.okta.com',
    'status.okta.com',
    'docs.auth0.com',
    'developer.auth0.com',
    'help.auth0.com',
    'support.auth0.com',
    'community.auth0.com',
    'status.auth0.com',
];
const SENSITIVE_GOOGLE_SUBDOMAINS = [
    'admin.google.com',
    'ads.google.com',
    'analytics.google.com',
    'business.google.com',
    'calendar.google.com',
    'chat.google.com',
    'colab.research.google.com',
    'console.cloud.google.com',
    'contacts.google.com',
    'docs.google.com',
    'drive.google.com',
    'gemini.google.com',
    'groups.google.com',
    'keep.google.com',
    'lookerstudio.google.com',
    'mail.google.com',
    'meet.google.com',
    'passwords.google.com',
    'pay.google.com',
    'photos.google.com',
    'script.google.com',
    'shell.cloud.google.com',
    'sites.google.com',
    'ssh.cloud.google.com',
    'takeout.google.com',
    'voice.google.com',
];
const SENSITIVE_QUERY_PARAMS = new Set([
    'access_token',
    'id_token',
    'refresh_token',
    'client_secret',
    'api_key',
    'apikey',
    'password',
    'passwd',
    'passcode',
    'pwd',
    'otp',
    'totp',
    'mfa',
    'pin',
    'sid',
    'session_id',
    'session-id',
    'sessionid',
    'auth_token',
    'session_token',
    'csrf_token',
    'xsrf_token',
    'samlresponse',
    'samlrequest',
    'x-goog-signature',
    'x-goog-credential',
    'x-amz-security-token',
    'x-amz-signature',
    'x-amz-credential',
    'code',
    'state',
    'token',
    'sig',
    'signature',
    'key',
    'secret',
]);
/** Generic credential-bearing parameter/field name suffixes (`foo_token`). */
const SENSITIVE_NAME_SUFFIX_RE = /(?:[-_.](?:token|sig|signature|key|secret|credential|password|passcode|pwd|otp|totp|mfa|pin|sid)|session[-_]?id)$/i;
function isSensitiveParamName(rawName) {
    const name = rawName.trim().toLowerCase();
    return (SENSITIVE_QUERY_PARAMS.has(name) ||
        SENSITIVE_NAME_SUFFIX_RE.test(name) ||
        isSecretBodyFieldName(name));
}
/** Normalized (case- and `[_-]`-stripped) substrings identifying credential keys. */
const SECRET_BODY_KEY_PATTERN_RE = /token|secret|password|passwd|passcode|passphrase|apikey|privatekey|assertion|verifier/;
const SECRET_BODY_EXACT_KEYS = new Set([
    'code',
    'state',
    'otp',
    'totp',
    'mfa',
    'pin',
    'pwd',
    'sid',
    'session_id',
    'session-id',
    'sessionid',
]);
const SECRET_BODY_DELIMITED_SUFFIX_RE = /(?:^|[_.-])(?:otp|totp|mfa|pwd|pin|sid|session[-_]?id)$/;
function isSecretBodyFieldName(rawKey) {
    const lower = rawKey.trim().toLowerCase();
    if (!lower) {
        return false;
    }
    if (SECRET_BODY_EXACT_KEYS.has(lower) ||
        SECRET_BODY_DELIMITED_SUFFIX_RE.test(lower)) {
        return true;
    }
    const compact = lower.replace(/[_-]/g, '');
    return (SECRET_BODY_KEY_PATTERN_RE.test(compact) ||
        /sessionid$/.test(compact) ||
        /(?:auth|authorization|oauth|device|user|verification|security|onetime|otp|totp|mfa)code$/.test(compact));
}
const JSON_STRING_FIELD_RE = /("([^"\\]{1,128})"\s*:\s*)"(?:[^"\\]|\\.|\\$)*("|$)/g;
const JSON_NUMERIC_FIELD_RE = /("([^"\\]{1,128})"\s*:\s*)-?\d+(?:\.\d+)?(?=[,}\]\s]|$)/g;
const FORM_FIELD_RE = /(^|[?#&\s])([A-Za-z0-9_.-]{1,128})=(?!(?:\[REDACTED\]|%5BREDACTED%5D)(?=[&#\s]|$))/g;
const DECODED_FORM_FIELD_RE = /(^|[?#&\s])([A-Za-z0-9_.-]{1,128})=(?!(?:\[REDACTED\]|%5BREDACTED%5D)(?=[&#]|$))/g;
const POST_URL_FORM_FIELD_RE = /(^|[?#&\s])([A-Za-z0-9_.-]{1,128})=(?!\[REDACTED\]|%5BREDACTED%5D)/g;
const NESTED_QUERY_KEY_RE = /[?#&]([A-Za-z0-9_.-]{1,128})$/;
const PCT_ENCODED_RE = /%[0-9A-Fa-f]{2}/;
const FORMAT_CHARS_RE = /\p{Cf}|[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD]|\uDB40[\uDC00-\uDC7F]/gu;
const UNTRUSTED_TAG_RE = /<[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*\/?[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*untrusted_page_content[^>]*>|<[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*\/?[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*untrusted_page_content/gi;
const OTPAUTH_URI_PREFIX_RE = /(?:(?<![A-Za-z0-9])|(?<=%(?:25)?[0-9A-Fa-f]{2}|(?:\\|%5C)(?:[nrtbf]|x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4})))otpauth(?:-migration)?(?::|\\u003a|%3A|%253A)(?:\/|\\\/|\\u002f|%2F|%252F){2}/i;
const OTPAUTH_URI_PREFIX_GLOBAL_RE = new RegExp(OTPAUTH_URI_PREFIX_RE.source, 'gi');
const OTPAUTH_QUERY_DELIM_RE = /(?:\?|\\\?|%3F|%253F|\\u003f)./i;
const OTPAUTH_APOSTROPHE_CONT_RE = /[\p{L}\p{N}%+_.:!~*()/?\\@=-]/uy;
const OTPAUTH_HTML_ENTITY_RE = /&(?:#0{0,4}39|#x0{0,4}27|apos|#0{0,4}43|#x0{0,4}2b);/iy;
// Matches a word boundary, a percent-encoded non-alphanumeric delimiter (e.g.
// `%7B`, `%3C`, `%22` emitted by `new URL()`), or a JSON/JS escape prefix.
const TOKEN_START_SRC = '(?:(?<![A-Za-z0-9_])|(?<=%(?:25)?(?:[012][0-9A-Fa-f]|3[A-Fa-f]|40|5[B-Fb-f]|60|7[B-Fb-f]|[89A-Fa-f][0-9A-Fa-f])|(?:\\\\|%5C)(?:[nrtbf]|x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4})))';
const STATIC_TOKEN_SRC = `${TOKEN_START_SRC}(?:ya29\\.[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|eyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,})`;
const SECRET_VALUE_TOKEN_RE = new RegExp(`\\b(?:Bearer|Basic)\\s+[A-Za-z0-9._~+/-]+=*|${STATIC_TOKEN_SRC}`, 'gi');
// Decoded query components omit prose `Basic <word>` (e.g. `?q=basic+plan`);
// `DECODED_BASIC_TOKEN_RE` matches `Basic` only for RFC 7617 Base64 credentials.
const DECODED_QUERY_TOKEN_RE = new RegExp(`\\bBearer\\s+[A-Za-z0-9._~+/-]+=*|${STATIC_TOKEN_SRC}`, 'gi');
const DECODED_BASIC_TOKEN_RE = /\bBasic\s+([A-Za-z0-9+/]{2,}={0,2})(?![A-Za-z0-9_~+/-]|=)/gi;
// Scanned separately so a 1Password Secret Key cannot shadow an overlapping
// `AIza` or `Basic` token inside `SECRET_VALUE_TOKEN_RE`.
const ONEPASSWORD_SECRET_KEY_RE = new RegExp(`${TOKEN_START_SRC}A3-[A-Z0-9]{6}-(?:[A-Z0-9]{11}|[A-Z0-9]{6}-[A-Z0-9]{5})(?:-[A-Z0-9]{5}){3}\\b`, 'gi');
const TRAILING_AUTH_SCHEME_RE = /(?:^|[^A-Za-z0-9_])(?:Bearer|Basic)$/i;
const TRAILING_BEARER_RE = /(?:^|[^A-Za-z0-9_])Bearer$/i;
const AUTH_TOKEN_CONT_RE = /\s+[A-Za-z0-9._~+/-]+=*/y;
const DELIM_TAIL_RE = /(?:$|\s|[;,](?:$|\s))/y;
const QUOTED_DELIM_TAIL_RE = /(?:$|\s|[;,>](?:$|\s))/y;
const JSON_VALUE_TAIL_RE = /\s*(?:$|[}\]]+(?:$|\s|,\s*["{[])|,\s*"[^"\\]{1,128}"\s*:)/y;
const SENSITIVE_HEADER_TOKEN_RE = /(?:^|[-_])(?:cookie|auth|authorization|token|secret|api[-_]?key|apikey|password|passwd|session[-_]?id|jwt|bearer|credential|csrf|xsrf)(?:$|[-_])/i;
function testAt(re, input, pos) {
    re.lastIndex = pos;
    return re.test(input);
}
function isOtpauthStopChar(input, index, stopAtAmp, apostropheMode) {
    const ch = input[index];
    if (ch === "'") {
        if (apostropheMode !== 'inline') {
            return apostropheMode === 'stop';
        }
        const next = input[index + 1];
        if (next === undefined) {
            return true;
        }
        if (testAt(OTPAUTH_APOSTROPHE_CONT_RE, input, index + 1)) {
            return false;
        }
        return !(next === '&' &&
            (!stopAtAmp || testAt(OTPAUTH_HTML_ENTITY_RE, input, index + 1)));
    }
    return (ch === '"' ||
        ch === '<' ||
        ch === '>' ||
        (stopAtAmp &&
            ch === '&' &&
            !testAt(OTPAUTH_HTML_ENTITY_RE, input, index)) ||
        /\s/.test(ch));
}
function scanOtpauthTokenEnd(input, start, stopAtAmp, apostropheMode) {
    let i = start;
    while (i < input.length &&
        !isOtpauthStopChar(input, i, stopAtAmp, apostropheMode)) {
        i++;
    }
    return i;
}
function collectJsonSpans(input, spans) {
    const strings = [];
    const secretClamps = [];
    if (!input.includes('"')) {
        return { strings, secretClamps };
    }
    for (const m of input.matchAll(JSON_STRING_FIELD_RE)) {
        const idx = m.index ?? 0;
        const valStart = idx + m[1].length;
        const valEnd = idx + m[0].length;
        const secret = isSecretBodyFieldName(m[2]);
        if (secret) {
            spans.push({ start: valStart, end: valEnd, quoted: true });
        }
        if (m[3] === '"') {
            const innerEnd = valEnd - 1;
            const clampOtpauth = secret || testAt(JSON_VALUE_TAIL_RE, input, valEnd);
            strings.push({ start: valStart + 1, end: innerEnd, clampOtpauth });
            if (secret) {
                secretClamps.push({
                    start: valStart + 1,
                    end: innerEnd,
                    limit: innerEnd,
                });
            }
        }
    }
    for (const m of input.matchAll(JSON_NUMERIC_FIELD_RE)) {
        if (isSecretBodyFieldName(m[2])) {
            const idx = m.index ?? 0;
            spans.push({
                start: idx + m[1].length,
                end: idx + m[0].length,
                quoted: true,
            });
        }
    }
    return { strings, secretClamps };
}
/**
 * Collects `otpauth://` and `otpauth-migration://` URI spans (literal,
 * JSON-escaped, and single-/double-percent-encoded) in linear time, allowing
 * `[ \t]+`-separated label segments before a query delimiter without crossing
 * newlines or leaving trailing prose redacted when no query delimiter follows.
 */
function collectOtpauthSpans(input, jsonStrings, spans) {
    const clamps = [];
    if (!OTPAUTH_URI_PREFIX_RE.test(input)) {
        return clamps;
    }
    let jIdx = 0;
    OTPAUTH_URI_PREFIX_GLOBAL_RE.lastIndex = 0;
    for (let m = OTPAUTH_URI_PREFIX_GLOBAL_RE.exec(input); m !== null; m = OTPAUTH_URI_PREFIX_GLOBAL_RE.exec(input)) {
        const start = m.index;
        const bodyStart = start + m[0].length;
        while (jIdx < jsonStrings.length && jsonStrings[jIdx].end <= start) {
            jIdx++;
        }
        const jb = jIdx < jsonStrings.length && jsonStrings[jIdx].start <= start
            ? jsonStrings[jIdx]
            : undefined;
        const prev = start > 0 ? input[start - 1] : '';
        const openQuote = prev === '"' || prev === "'" ? prev : '';
        const mode = openQuote === "'" ? 'stop' : openQuote === '"' || jb ? 'allow' : 'inline';
        // Percent-encoded URIs stop at `&` to keep sibling query/form params.
        const stopAtAmp = m[0].includes('%');
        const firstEnd = scanOtpauthTokenEnd(input, bodyStart, stopAtAmp, mode);
        if (firstEnd === bodyStart) {
            continue;
        }
        let end = firstEnd;
        if (!OTPAUTH_QUERY_DELIM_RE.test(input.slice(bodyStart, firstEnd))) {
            let pos = mode === 'inline' && input[firstEnd] === "'" ? firstEnd + 1 : firstEnd;
            while (input[pos] === ' ' || input[pos] === '\t') {
                while (input[pos] === ' ' || input[pos] === '\t') {
                    pos++;
                }
                if (pos >= input.length ||
                    isOtpauthStopChar(input, pos, stopAtAmp, mode)) {
                    break;
                }
                const tokEnd = scanOtpauthTokenEnd(input, pos, stopAtAmp, mode);
                const token = input.slice(pos, tokEnd);
                const qMatch = OTPAUTH_QUERY_DELIM_RE.exec(token);
                const pMatch = OTPAUTH_URI_PREFIX_RE.exec(token);
                if (pMatch && (!qMatch || pMatch.index < qMatch.index)) {
                    break;
                }
                if (qMatch) {
                    end = tokEnd;
                    break;
                }
                pos = mode === 'inline' && input[tokEnd] === "'" ? tokEnd + 1 : tokEnd;
            }
        }
        spans.push({ start, end, quoted: false });
        let limit = jb?.clampOtpauth ? jb.end : Number.MAX_SAFE_INTEGER;
        if (openQuote &&
            input[end] === openQuote &&
            testAt(QUOTED_DELIM_TAIL_RE, input, end + 1)) {
            limit = Math.min(limit, end);
        }
        if (limit < Number.MAX_SAFE_INTEGER) {
            clamps.push({ start, end, limit });
        }
        OTPAUTH_URI_PREFIX_GLOBAL_RE.lastIndex = end;
    }
    return clamps;
}
/**
 * Collects sensitive `key=value` value spans in linear time. Non-sensitive
 * keys advance only past `=` so `#secret=` and nested `?secret=` are never
 * skipped; sensitive values stop at `&` (and whitespace when `stopAtWhitespace`
 * is true), clamped to any enclosing `clampSets` entry.
 */
function collectFormFieldSpans(input, pattern, stopAtWhitespace, secretClamps, clampSets, spans) {
    if (!input.includes('=')) {
        return;
    }
    const cursors = clampSets.map(() => 0);
    let sjIdx = 0;
    pattern.lastIndex = 0;
    for (let m = pattern.exec(input); m !== null; m = pattern.exec(input)) {
        if (!isSecretBodyFieldName(m[2])) {
            continue;
        }
        const keyStart = m.index + m[1].length;
        const valStart = m.index + m[0].length;
        let limit = input.length;
        for (let c = 0; c < clampSets.length; c++) {
            const set = clampSets[c];
            let idx = cursors[c];
            while (idx < set.length && set[idx].end <= keyStart) {
                idx++;
            }
            cursors[c] = idx;
            const b = set[idx];
            if (b && b.start <= keyStart && valStart <= b.end) {
                limit = Math.min(limit, b.limit);
            }
        }
        while (sjIdx < secretClamps.length && secretClamps[sjIdx].end < valStart) {
            sjIdx++;
        }
        let valEnd = valStart;
        while (valEnd < limit) {
            const sc = secretClamps[sjIdx];
            // Closed secret JSON string values collapse to `"[REDACTED]"` (no `&` or
            // `\s`), so jump across them when scanning an enclosing form-field value.
            if (sc && valEnd === sc.start - 1 && sc.end + 1 <= limit) {
                valEnd = sc.end + 1;
                sjIdx++;
                continue;
            }
            if (input[valEnd] === '&' ||
                (stopAtWhitespace && /\s/.test(input[valEnd]))) {
                break;
            }
            valEnd++;
        }
        spans.push({ start: valStart, end: valEnd, quoted: false });
        pattern.lastIndex = valEnd;
    }
}
/**
 * Distinguishes RFC 7617 Base64 `Basic` `userid:password` credentials (valid
 * non-control UTF-8 containing `:`, padded or unpadded) from prose such as
 * `?q=basic+plan`, `?q=basic+type=`, or `?r=Basic+Only+plan`.
 */
function isLikelyBasicCredential(token) {
    const padded = token.endsWith('=');
    const rem = token.length % 4;
    if (token.length < (padded ? 4 : 6) || rem === 1 || (padded && rem !== 0)) {
        return false;
    }
    const b64 = rem === 0 ? token : token + '='.repeat(4 - rem);
    const decoded = Buffer.from(b64, 'base64').toString('utf8');
    if (!decoded.includes(':') || decoded.includes('\uFFFD')) {
        return false;
    }
    for (let i = 0; i < decoded.length; i++) {
        const code = decoded.charCodeAt(i);
        if (code < 0x20 || code === 0x7f) {
            return false;
        }
    }
    return true;
}
function collectTokenSpans(input, decodedQuery, spans) {
    const tokenRe = decodedQuery ? DECODED_QUERY_TOKEN_RE : SECRET_VALUE_TOKEN_RE;
    const trailingRe = decodedQuery
        ? TRAILING_BEARER_RE
        : TRAILING_AUTH_SCHEME_RE;
    tokenRe.lastIndex = 0;
    for (let m = tokenRe.exec(input); m !== null; m = tokenRe.exec(input)) {
        const start = m.index;
        let end = start + m[0].length;
        // Extend across chained schemes (`Bearer Bearer TOK`, `Bearer x-Bearer TOK`).
        while (end < input.length &&
            trailingRe.test(input.slice(Math.max(start, end - 7), end))) {
            AUTH_TOKEN_CONT_RE.lastIndex = end;
            const cont = AUTH_TOKEN_CONT_RE.exec(input);
            if (!cont) {
                break;
            }
            end += cont[0].length;
        }
        spans.push({ start, end, quoted: false });
        tokenRe.lastIndex = end;
    }
    if (decodedQuery && input.length >= 10) {
        DECODED_BASIC_TOKEN_RE.lastIndex = 0;
        for (let m = DECODED_BASIC_TOKEN_RE.exec(input); m !== null; m = DECODED_BASIC_TOKEN_RE.exec(input)) {
            if (isLikelyBasicCredential(m[1])) {
                spans.push({ start: m.index, end: m.index + m[0].length, quoted: false });
            }
            else {
                DECODED_BASIC_TOKEN_RE.lastIndex = m.index + 5;
            }
        }
    }
    if (input.length >= 34 && input.includes('-')) {
        for (const m of input.matchAll(ONEPASSWORD_SECRET_KEY_RE)) {
            const idx = m.index ?? 0;
            spans.push({ start: idx, end: idx + m[0].length, quoted: false });
        }
    }
}
function mergeSpans(spans) {
    if (spans.length <= 1) {
        return spans;
    }
    spans.sort((a, b) => a.start - b.start ||
        b.end - a.end ||
        (a.quoted === b.quoted ? 0 : a.quoted ? -1 : 1));
    const merged = [spans[0]];
    for (let i = 1; i < spans.length; i++) {
        const next = spans[i];
        const cur = merged[merged.length - 1];
        if (next.start < cur.end ||
            (next.start === cur.end && !cur.quoted && !next.quoted)) {
            if (next.end > cur.end) {
                cur.end = next.end;
                cur.quoted = false;
            }
        }
        else {
            merged.push(next);
        }
    }
    return merged;
}
/**
 * Collects and merges all secret spans against the original `input` so earlier
 * detectors never mutate away delimiters or prefixes needed by later ones.
 */
function collectSecretSpans(input, options = {}) {
    const stopAtWhitespace = options.stopAtWhitespace ?? true;
    const pattern = options.formFieldPattern ??
        (stopAtWhitespace ? FORM_FIELD_RE : DECODED_FORM_FIELD_RE);
    const spans = [];
    const json = collectJsonSpans(input, spans);
    const otpClamps = collectOtpauthSpans(input, json.strings, spans);
    const clampSets = [json.secretClamps, otpClamps];
    if (options.formClampBounds?.length) {
        clampSets.push(options.formClampBounds);
    }
    collectFormFieldSpans(input, pattern, stopAtWhitespace, json.secretClamps, clampSets, spans);
    collectTokenSpans(input, options.decodedQuery ?? false, spans);
    return mergeSpans(spans);
}
function redactSecretsInText(input, options = {}) {
    const spans = collectSecretSpans(input, options);
    if (spans.length === 0) {
        return input;
    }
    let out = '';
    let cursor = 0;
    for (const span of spans) {
        out += input.slice(cursor, span.start);
        out += span.quoted ? '"[REDACTED]"' : '[REDACTED]';
        cursor = span.end;
    }
    return out + input.slice(cursor);
}
function stripControlChars(input, multiline) {
    let out = '';
    for (let i = 0; i < input.length; i++) {
        const code = input.charCodeAt(i);
        const isLineWs = code === 0x09 || code === 0x0a || code === 0x0d;
        if (code === 0x7f || (code < 0x20 && !isLineWs)) {
            if (!multiline) {
                out += ' ';
            }
            continue;
        }
        if (!multiline && isLineWs) {
            out += ' ';
            continue;
        }
        out += input[i];
    }
    return multiline ? out : out.replace(/ {2,}/g, ' ').trim();
}
function stripUntrustedCharsAndTags(raw, multiline) {
    let cur = raw;
    for (;;) {
        const prev = cur;
        // Strip control chars before tags so `</untrusted_page\x01_content>`
        // cannot reassemble into a real boundary tag.
        cur = stripControlChars(cur.replace(FORMAT_CHARS_RE, ''), multiline).replace(UNTRUSTED_TAG_RE, '');
        if (cur === prev) {
            return cur;
        }
    }
}
/** Strips format chars, control chars, secret tokens, and untrusted tags. */
function sanitizeUntrustedNetworkText(raw, maxChars, multiline = false) {
    if (!raw) {
        return '';
    }
    const cur = redactSecretsInText(stripUntrustedCharsAndTags(raw, multiline));
    return cur.length > maxChars ? cur.slice(0, maxChars) : cur;
}
function normalizeHost(rawHost) {
    return rawHost
        .trim()
        .toLowerCase()
        .replace(/^\[|\]$/g, '')
        .replace(/%.*$/, '')
        .replace(/\.+$/, '')
        .replace(/^www\./, '');
}
function isLinkLocalMetadataHost(host) {
    if (/^fe[89ab][0-9a-f]*:/i.test(host)) {
        return true;
    }
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host) ??
        /^(?:0*:){0,5}0*:(?:ffff|0{1,4}):(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i.exec(host);
    return Boolean(m && Number(m[1]) === 169 && Number(m[2]) === 254);
}
/** Extracts an `http(s)` origin from `rawUrl`, or returns `undefined`. */
function extractHttpOrigin(rawUrl) {
    if (!rawUrl) {
        return undefined;
    }
    try {
        const parsed = new URL(rawUrl);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
            ? parsed.origin
            : undefined;
    }
    catch {
        return undefined;
    }
}
function isLoopbackOrigin(origin) {
    if (!origin) {
        return false;
    }
    try {
        const host = normalizeHost(new URL(origin).hostname);
        return (host === 'localhost' ||
            host.endsWith('.localhost') ||
            host === '::1' ||
            /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host));
    }
    catch {
        return false;
    }
}
/** Returns `true` when `rawUrl` targets a protected IdP, SSO, or metadata. */
function isProtectedNetworkUrl(rawUrl) {
    let current = (rawUrl ?? '').trim();
    if (!current) {
        return true;
    }
    for (let depth = 0; depth < 8; depth++) {
        let parsed;
        try {
            parsed = new URL(current);
        }
        catch {
            return depth === 0;
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return true;
        }
        const host = normalizeHost(parsed.hostname);
        if (!host || isLinkLocalMetadataHost(host)) {
            return true;
        }
        if (PROTECTED_EXACT_OR_SUBDOMAIN_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
            return true;
        }
        const path = parsed.pathname.toLowerCase();
        if (PROTECTED_OAUTH_TOKEN_ENDPOINTS.some(([h, prefix]) => host === h && path.startsWith(prefix))) {
            return true;
        }
        const isPublicIdpDoc = PROTECTED_IDP_PUBLIC_HOSTS.some((pub) => host === pub || host.endsWith(`.${pub}`));
        if (!isPublicIdpDoc &&
            PROTECTED_WILDCARD_SUFFIXES.some((sfx) => host.endsWith(sfx))) {
            return true;
        }
        const nestedUrl = parsed.searchParams.get('url') ??
            parsed.searchParams.get('continue') ??
            parsed.searchParams.get('redirect_uri');
        const isNestedHttp = Boolean(nestedUrl && /^https?:\/\//i.test(nestedUrl));
        if (isNestedHttp && nestedUrl && nestedUrl !== current) {
            current = nestedUrl;
            continue;
        }
        return false;
    }
    return true;
}
/** Checks if `rawUrl` is a cross-origin request to a sensitive Google host. */
function isCrossOriginSensitiveGoogleUrl(rawUrl, documentOrigin) {
    try {
        const parsed = new URL(rawUrl);
        if (documentOrigin && parsed.origin === documentOrigin) {
            return false;
        }
        const host = normalizeHost(parsed.hostname);
        return (host === 'corp.google.com' ||
            host.endsWith('.corp.google.com') ||
            SENSITIVE_GOOGLE_SUBDOMAINS.some((s) => host === s || host.endsWith(`.${s}`)));
    }
    catch {
        return true;
    }
}
function decodeFormComponent(raw) {
    const spaced = raw.includes('+') ? raw.replace(/\+/g, ' ') : raw;
    if (!spaced.includes('%') || !PCT_ENCODED_RE.test(spaced)) {
        return spaced;
    }
    try {
        return decodeURIComponent(spaced);
    }
    catch {
        // Match WHATWG URLSearchParams lossy UTF-8 decoding so a stray `%` or `%FF`
        // cannot hide a subsequent `%3Fpassword%3D...` payload.
        return new URLSearchParams(`v=${raw}`).get('v') ?? spaced;
    }
}
function encodeFormComponent(value) {
    try {
        return encodeURIComponent(value).replace(/[!'()~]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
    }
    catch {
        return new URLSearchParams([['v', value]]).toString().slice(2);
    }
}
function isSensitiveQueryKey(decodedKey) {
    const trimmed = decodedKey.trim();
    if (isSensitiveParamName(trimmed)) {
        return true;
    }
    const nested = NESTED_QUERY_KEY_RE.exec(trimmed.slice(-129));
    return nested !== null && isSensitiveParamName(nested[1]);
}
function scrubDecodedQueryComponent(decoded) {
    return redactSecretsInText(decoded, {
        stopAtWhitespace: false,
        decodedQuery: true,
    });
}
/**
 * Scrubs `parsed.search` in a single `O(N)` pass over raw `&`-delimited pairs,
 * re-encoding only pairs that change so untouched sibling keys/values (e.g.
 * `??password=...`) and duplicate parameter names stay intact.
 */
function scrubQueryString(search) {
    const pairs = search.slice(1).split('&');
    let changed = false;
    for (let i = 0; i < pairs.length; i++) {
        const pair = pairs[i];
        if (!pair) {
            continue;
        }
        const eq = pair.indexOf('=');
        const rawKey = eq === -1 ? pair : pair.slice(0, eq);
        const decodedKey = decodeFormComponent(rawKey);
        if (OTPAUTH_URI_PREFIX_RE.test(decodedKey)) {
            pairs[i] = '%5BREDACTED%5D';
            changed = true;
            continue;
        }
        const sensitiveKey = isSensitiveQueryKey(decodedKey);
        const scrubbedKey = scrubDecodedQueryComponent(decodedKey);
        const outKey = scrubbedKey === decodedKey ? rawKey : encodeFormComponent(scrubbedKey);
        if (eq === -1) {
            if (sensitiveKey) {
                pairs[i] = `${outKey}=%5BREDACTED%5D`;
                changed = true;
            }
            else if (outKey !== rawKey) {
                pairs[i] = outKey;
                changed = true;
            }
            continue;
        }
        const rawVal = pair.slice(eq + 1);
        let outVal = rawVal;
        if (sensitiveKey) {
            outVal = '%5BREDACTED%5D';
        }
        else if (rawVal) {
            const decodedVal = decodeFormComponent(rawVal);
            if (OTPAUTH_URI_PREFIX_RE.test(decodedVal)) {
                outVal = '%5BREDACTED%5D';
            }
            else {
                const scrubbedVal = scrubDecodedQueryComponent(decodedVal);
                if (scrubbedVal !== decodedVal) {
                    outVal = encodeFormComponent(scrubbedVal);
                }
            }
        }
        if (outKey !== rawKey || outVal !== rawVal) {
            pairs[i] = `${outKey}=${outVal}`;
            changed = true;
        }
    }
    return changed ? `?${pairs.join('&')}` : undefined;
}
/** Scrubs URL userinfo credentials and sensitive query parameters. */
function sanitizeNetworkUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl.trim());
        if ((parsed.protocol === 'otpauth:' ||
            parsed.protocol === 'otpauth-migration:') &&
            (parsed.hostname || parsed.pathname || parsed.search || parsed.hash)) {
            return '[REDACTED]';
        }
        parsed.username = '';
        parsed.password = '';
        if (parsed.search.length > 1) {
            const nextSearch = scrubQueryString(parsed.search);
            if (nextSearch !== undefined) {
                parsed.search = nextSearch;
            }
        }
        return sanitizeUntrustedNetworkText(parsed.toString(), exports.MAX_URL_CHARS);
    }
    catch {
        return '';
    }
}
/** Returns `true` when `rawName` carries cookies, auth tokens, or secrets. */
function isSensitiveHeaderName(rawName) {
    const name = rawName.trim().toLowerCase();
    if (!name || name.startsWith(':')) {
        return true;
    }
    if (name.startsWith('access-control-') || name.startsWith('sec-')) {
        return false;
    }
    if (name === 'cookie' ||
        name === 'cookie2' ||
        name === 'set-cookie' ||
        name === 'set-cookie2' ||
        name === 'authorization' ||
        name === 'proxy-authorization' ||
        name === 'www-authenticate' ||
        name === 'proxy-authenticate' ||
        name.startsWith('x-goog-') ||
        name.startsWith('x-google-') ||
        name.startsWith('x-uberproxy-') ||
        name.startsWith('uberproxy-') ||
        name.startsWith('x-beyondcorp-') ||
        name.startsWith('cf-access-') ||
        name.includes('csrf') ||
        name.includes('xsrf')) {
        return true;
    }
    return SENSITIVE_HEADER_TOKEN_RE.test(name);
}
/** Headers whose whole value is a single URL. */
const URL_HEADER_NAMES = new Set([
    'location',
    'referer',
    'origin',
    'content-location',
]);
const LINK_URL_RE = /<([^>]*)>/g;
const REFRESH_URL_RE = /(url\s*=\s*(['"]?))([^'"\s;]+)/gi;
function normalizeHeaderUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl.trim());
        parsed.username = '';
        parsed.password = '';
        return parsed.toString();
    }
    catch {
        return '';
    }
}
function filterWithMap(text, map, dropRe, deleted) {
    let clean = '';
    const origIdx = new Int32Array(text.length);
    let prevSpace = false;
    dropRe.lastIndex = 0;
    let m = dropRe.exec(text);
    for (let i = 0; i < text.length;) {
        if (m && i === m.index) {
            if (deleted && m[0].length > 0) {
                const last = i + m[0].length - 1;
                deleted.push({
                    start: map ? map[i] : i,
                    end: (map ? map[last] : last) + 1,
                });
            }
            i += m[0].length;
            m = dropRe.exec(text);
            continue;
        }
        const code = text.charCodeAt(i);
        const ch = code < 0x20 || code === 0x7f ? ' ' : text[i];
        if (ch !== ' ' || !prevSpace) {
            origIdx[clean.length] = map ? map[i] : i;
            clean += ch;
            prevSpace = ch === ' ';
        }
        i++;
    }
    const lead = clean.length - clean.trimStart().length;
    const trimmed = clean.trim();
    return {
        clean: trimmed,
        origIdx: origIdx.subarray(lead, lead + trimmed.length),
    };
}
/**
 * Fixed-point single-line `stripUntrustedCharsAndTags` retaining each surviving
 * character's index in `raw` and the `raw` ranges deleted by `UNTRUSTED_TAG_RE`.
 */
function stripUntrustedWithMap(raw) {
    const deletedTags = [];
    let state = filterWithMap(raw, null, FORMAT_CHARS_RE);
    for (;;) {
        const prev = state.clean;
        if (testAt(UNTRUSTED_TAG_RE, state.clean, 0)) {
            state = filterWithMap(state.clean, state.origIdx, UNTRUSTED_TAG_RE, deletedTags);
        }
        if (testAt(FORMAT_CHARS_RE, state.clean, 0)) {
            state = filterWithMap(state.clean, state.origIdx, FORMAT_CHARS_RE);
        }
        if (state.clean === prev) {
            if (deletedTags.length > 1) {
                deletedTags.sort((a, b) => a.start - b.start || a.end - b.end);
            }
            return { ...state, deletedTags };
        }
    }
}
function mapHeaderUrlSpans(rawUrlSpans, clean, origIdx, deletedTags) {
    const urlSpans = [];
    const formClampBounds = [];
    let k = 0;
    let tIdx = 0;
    for (const u of rawUrlSpans) {
        while (k < origIdx.length && origIdx[k] < u.start) {
            k++;
        }
        const cStart = k;
        while (k < origIdx.length && origIdx[k] < u.end) {
            k++;
        }
        while (tIdx < deletedTags.length && deletedTags[tIdx].end <= u.start) {
            tIdx++;
        }
        const hitsTag = tIdx < deletedTags.length && deletedTags[tIdx].start < u.end;
        if (cStart >= k || (!u.normalize && hitsTag)) {
            continue;
        }
        urlSpans.push({
            start: cStart,
            end: k,
            openDelim: u.openDelim,
            normalize: u.normalize,
        });
        if (hitsTag || k >= clean.length || origIdx[k] !== u.end) {
            continue;
        }
        const ch = clean[k];
        let closed = false;
        if (u.openDelim === '<') {
            closed = ch === '>';
        }
        else if (u.openDelim !== '') {
            closed = ch === u.openDelim && testAt(DELIM_TAIL_RE, clean, k + 1);
        }
        else {
            closed =
                (ch === ';' || ch === ',') &&
                    (k + 1 >= clean.length || /\s/.test(clean[k + 1]));
        }
        if (closed) {
            formClampBounds.push({ start: cStart, end: k, limit: k });
        }
    }
    return { urlSpans, formClampBounds };
}
/**
 * Sanitizes `Link` and `Refresh` headers by merging raw-header secret spans
 * (collected before URL scrubbing so `Bearer`/`Basic`, JSON keys, spaced
 * `otpauth` URIs, and unclosed `password=p@ss;word` tails are never split by a
 * URL boundary) with `sanitizeNetworkUrl` on each `urlSpan` (matched before
 * C0/DEL stripping so control bytes cannot truncate unquoted URLs).
 */
function sanitizeHeaderWithUrls(rawHeader, rawUrlSpans) {
    if (!rawHeader || rawUrlSpans.length === 0) {
        return sanitizeUntrustedNetworkText(rawHeader, exports.MAX_HEADER_VALUE_CHARS);
    }
    // Pre-normalize `Link` URLs and the first `Refresh` URL (dropping invalid
    // ones and encoding interior quotes/C0 bytes without yet redacting query
    // secrets) so invalid `<...>`/`url=` tokens cannot skew quote pairing or
    // hide cross-boundary `Bearer`/`Basic` and JSON keys.
    let norm = '';
    let pos = 0;
    const normUrlSpans = [];
    for (const u of rawUrlSpans) {
        norm += rawHeader.slice(pos, u.start);
        const orig = rawHeader.slice(u.start, u.end);
        let text = u.normalize ? normalizeHeaderUrl(orig) : orig;
        if (!text &&
            u.normalize &&
            u.openDelim !== '<' &&
            !/[&<>"'\s]/.test(orig) &&
            stripUntrustedCharsAndTags(orig, false) === orig) {
            // Keep clean percent-encoded `otpauth` prefixes so spaced tails redact.
            const otp = OTPAUTH_URI_PREFIX_RE.exec(orig);
            if (otp && otp.index === 0 && otp[0].length < orig.length) {
                text = orig;
            }
        }
        if (text) {
            normUrlSpans.push({
                start: norm.length,
                end: norm.length + text.length,
                openDelim: u.openDelim,
                normalize: u.normalize,
            });
            norm += text;
        }
        pos = u.end;
    }
    norm += rawHeader.slice(pos);
    if (normUrlSpans.length === 0) {
        return sanitizeUntrustedNetworkText(norm, exports.MAX_HEADER_VALUE_CHARS);
    }
    // Assemble directly from `clean` (with boundary tags and format chars already
    // removed) so a `urlSpan` can never encode/drop a tag's `>` and resurrect a
    // deleted `<untrusted_page_content ...>` body.
    const { clean: raw, origIdx, deletedTags } = stripUntrustedWithMap(norm);
    const { urlSpans, formClampBounds } = mapHeaderUrlSpans(normUrlSpans, raw, origIdx, deletedTags);
    const rawSpans = collectSecretSpans(raw, { formClampBounds }).filter((s) => s.start < s.end);
    let out = '';
    let cursor = 0;
    let uIdx = 0;
    let sIdx = 0;
    const consumeCrossing = (initialEnd, nextU) => {
        let end = initialEnd;
        let j = nextU;
        for (;;) {
            while (j < urlSpans.length && urlSpans[j].start < end) {
                end = Math.max(end, urlSpans[j++].end);
            }
            while (sIdx < rawSpans.length && rawSpans[sIdx].end <= end) {
                sIdx++;
            }
            if (sIdx >= rawSpans.length || rawSpans[sIdx].start >= end) {
                uIdx = j;
                return end;
            }
            end = rawSpans[sIdx++].end;
        }
    };
    for (;;) {
        while (uIdx < urlSpans.length && urlSpans[uIdx].end <= cursor) {
            uIdx++;
        }
        while (sIdx < rawSpans.length && rawSpans[sIdx].end <= cursor) {
            sIdx++;
        }
        const u = urlSpans[uIdx];
        const s = rawSpans[sIdx];
        if (!u && !s) {
            break;
        }
        if (s && (!u || s.start < u.start)) {
            sIdx++;
            const end = consumeCrossing(s.end, uIdx);
            out +=
                raw.slice(cursor, s.start) +
                    (s.quoted && end === s.end ? '"[REDACTED]"' : '[REDACTED]');
            cursor = end;
            continue;
        }
        while (sIdx < rawSpans.length &&
            rawSpans[sIdx].start > u.start &&
            rawSpans[sIdx].end <= u.end) {
            sIdx++;
        }
        const cross = rawSpans[sIdx];
        const origUrl = raw.slice(u.start, u.end);
        if (cross && cross.start < u.end) {
            sIdx++;
            const end = consumeCrossing(Math.max(cross.end, u.end), uIdx + 1);
            const keepQuotes = cross.start === u.start && cross.quoted && end === cross.end;
            const cand = cross.start > u.start && (u.normalize || normalizeHeaderUrl(origUrl))
                ? sanitizeNetworkUrl(`${raw.slice(u.start, cross.start)}[REDACTED]`)
                : '';
            out +=
                raw.slice(cursor, u.start) +
                    (cand || (keepQuotes ? '"[REDACTED]"' : '[REDACTED]'));
            cursor = end;
        }
        else {
            const sanitized = sanitizeNetworkUrl(origUrl);
            out += raw.slice(cursor, u.start) + sanitized;
            cursor = u.end;
            uIdx++;
            if (cross &&
                cross.start === u.end &&
                !cross.quoted &&
                (sanitized.endsWith('[REDACTED]') ||
                    sanitized.endsWith('%5BREDACTED%5D')) &&
                (uIdx >= urlSpans.length || cross.end <= urlSpans[uIdx].start)) {
                cursor = cross.end;
                sIdx++;
            }
        }
    }
    const finalText = redactSecretsInText(stripUntrustedCharsAndTags(out + raw.slice(cursor), false), { formFieldPattern: POST_URL_FORM_FIELD_RE });
    return finalText.length > exports.MAX_HEADER_VALUE_CHARS
        ? finalText.slice(0, exports.MAX_HEADER_VALUE_CHARS)
        : finalText;
}
function collectLinkUrlSpans(raw) {
    const spans = [];
    for (const m of raw.matchAll(LINK_URL_RE)) {
        if (m[1].length > 0) {
            const start = (m.index ?? 0) + 1;
            spans.push({
                start,
                end: start + m[1].length,
                openDelim: '<',
                normalize: true,
            });
        }
    }
    return spans;
}
function collectRefreshUrlSpans(entries) {
    const spans = [];
    let base = 0;
    let globalSeen = 0;
    for (const entry of entries) {
        let seen = 0;
        for (const m of entry.matchAll(REFRESH_URL_RE)) {
            const idx = m.index ?? 0;
            const url = m[3];
            const isFirst = globalSeen++ === 0;
            const atBoundary = idx === 0 || /[;\s,]/.test(entry[idx - 1]);
            const isEntryFirst = atBoundary && seen++ === 0;
            let noFmt = url;
            while (!isFirst && testAt(FORMAT_CHARS_RE, noFmt, 0)) {
                noFmt = noFmt.replace(FORMAT_CHARS_RE, '');
            }
            // Keep the first `url=` unanchored so invalid/relative or prefixed
            // first tokens (e.g. `/go?sig=...`, `xurl=https://u:pw@a/`) stay scrubbed;
            // require a delimiter boundary on later `url=` tokens (so `secret_url=`
            // stays a form field) and strip format chars before the clean check.
            if (isFirst ||
                (atBoundary &&
                    stripUntrustedCharsAndTags(noFmt, false) === noFmt &&
                    (isEntryFirst || normalizeHeaderUrl(noFmt) !== ''))) {
                const start = base + idx + m[1].length;
                const q = m[2];
                spans.push({
                    start,
                    end: start + url.length,
                    openDelim: q === '"' || q === "'" ? q : '',
                    normalize: isFirst,
                });
            }
        }
        // A trailing empty `url=` consumes the `,` from `join(', ')` as the first
        // `url=` match, so later entries must not inherit unanchored `isFirst`.
        if (globalSeen === 0 && /url\s*=\s*['"]?$/i.test(entry)) {
            globalSeen++;
        }
        base += entry.length + 2; // `, ` separator from `join(', ')`
    }
    return spans;
}
/** Strips sensitive headers and bounds remaining safe header values. */
function scrubNetworkHeaders(rawHeaders) {
    const out = {};
    if (!rawHeaders || typeof rawHeaders !== 'object') {
        return out;
    }
    let count = 0;
    for (const [rawKey, rawVal] of Object.entries(rawHeaders)) {
        if (count >= exports.MAX_HEADERS_PER_MESSAGE) {
            break;
        }
        const key = sanitizeUntrustedNetworkText(rawKey, 64).toLowerCase();
        if (!key || isSensitiveHeaderName(key)) {
            continue;
        }
        let strVal = '';
        let arrayEntries;
        if (Array.isArray(rawVal)) {
            arrayEntries = rawVal.map(String);
            strVal = arrayEntries.join(', ');
        }
        else if (typeof rawVal === 'string' ||
            typeof rawVal === 'number' ||
            typeof rawVal === 'boolean') {
            strVal = String(rawVal);
        }
        if (key === 'location' && isProtectedNetworkUrl(strVal)) {
            continue;
        }
        if (URL_HEADER_NAMES.has(key) && /^https?:\/\//i.test(strVal.trim())) {
            out[key] = sanitizeNetworkUrl(strVal);
        }
        else if (key === 'link') {
            out[key] = sanitizeHeaderWithUrls(strVal, collectLinkUrlSpans(strVal));
        }
        else if (key === 'refresh') {
            out[key] = sanitizeHeaderWithUrls(strVal, collectRefreshUrlSpans(arrayEntries ?? [strVal]));
        }
        else {
            out[key] = sanitizeUntrustedNetworkText(strVal, exports.MAX_HEADER_VALUE_CHARS);
        }
        count++;
    }
    return out;
}
/** Normalizes a CDP `ResourceType` token to lowercase Playwright convention. */
function normalizeResourceType(cdpType, method) {
    const lower = (cdpType ?? '').trim().toLowerCase();
    const isOptionsFallback = method === 'OPTIONS' && (!lower || lower === 'other');
    if (lower === 'preflight' || isOptionsFallback) {
        return 'preflight';
    }
    return lower || 'other';
}
/** Reports whether `mime` is a textual/JSON/XML/form MIME safe to preview. */
function isSafeTextualMime(mime) {
    const clean = (mime ?? '').split(';')[0].trim().toLowerCase();
    return (clean.startsWith('text/') ||
        clean === 'application/json' ||
        clean.endsWith('+json') ||
        clean === 'application/xml' ||
        clean.endsWith('+xml') ||
        clean === 'application/x-www-form-urlencoded' ||
        clean === 'application/graphql');
}
/** Reports whether headers and response body are SOP-safe to capture. */
function canCaptureCrossOriginDetails(requestUrl, documentOrigin, corsAllowOrigin) {
    const reqOrigin = extractHttpOrigin(requestUrl);
    if (!reqOrigin) {
        return false;
    }
    // Without a known document origin there is no SOP baseline to compare to.
    if (!documentOrigin) {
        return false;
    }
    if (reqOrigin === documentOrigin) {
        return true;
    }
    if (isLoopbackOrigin(reqOrigin) && isLoopbackOrigin(documentOrigin)) {
        return true;
    }
    // `ACAO: *` is not honored for credentialed requests and says nothing about
    // no-cors fetches, so only an exact echo of the document origin proves the
    // page itself could read this response.
    return (corsAllowOrigin ?? '').trim() === documentOrigin;
}
