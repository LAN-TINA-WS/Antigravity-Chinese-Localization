"use strict";
/**
 * Pure, Electron-free public-suffix and shared-hosting tables shared by
 * `guestCrossSiteCredentials.ts`, `webviewCookieSites.ts`, and
 * `chromeCookieImporter.ts` so Hub site grouping stays in lockstep without
 * adding an external PSL dependency.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHARED_HOSTING_SUFFIXES = exports.CC_GENERIC_SECOND_LEVELS = exports.MULTI_LABEL_PUBLIC_SUFFIXES = void 0;
exports.extractRegistrableDomain = extractRegistrableDomain;
/**
 * Second-level labels of country-code TLDs that are registries themselves
 * (`example.co.uk`), so a registrable domain under them keeps three labels.
 *
 * Mirrors `getSchemefulSite` in the agent UI toolkit's
 * `agentBrowser/subframeProtocol.ts`.
 */
exports.MULTI_LABEL_PUBLIC_SUFFIXES = new Set([
    'ac.in',
    'ac.jp',
    'ac.kr',
    'ac.uk',
    'ac.za',
    'co.id',
    'co.il',
    'co.in',
    'co.jp',
    'co.ke',
    'co.kr',
    'co.nz',
    'co.th',
    'co.uk',
    'co.ve',
    'co.za',
    'com.ar',
    'com.au',
    'com.br',
    'com.cn',
    'com.co',
    'com.eg',
    'com.hk',
    'com.mx',
    'com.my',
    'com.ng',
    'com.pe',
    'com.ph',
    'com.pk',
    'com.sa',
    'com.sg',
    'com.tr',
    'com.tw',
    'com.ua',
    'com.vn',
    'edu.au',
    'edu.cn',
    'go.jp',
    'go.kr',
    'gob.mx',
    'gov.au',
    'gov.cn',
    'gov.in',
    'gov.uk',
    'gov.za',
    'ltd.uk',
    'me.uk',
    'ne.jp',
    'net.au',
    'net.cn',
    'net.in',
    'or.jp',
    'or.kr',
    'or.th',
    'org.au',
    'org.cn',
    'org.in',
    'org.nz',
    'org.uk',
    'plc.uk',
]);
/**
 * Generic second-level labels that country-code registries commonly sell
 * under (`example.com.ng`, `example.or.th`). Any `<label>.<two-letter TLD>`
 * with one of them is treated as a public suffix.
 */
exports.CC_GENERIC_SECOND_LEVELS = new Set([
    'ac',
    'co',
    'com',
    'edu',
    'go',
    'gob',
    'gouv',
    'gov',
    'ltd',
    'me',
    'mil',
    'ne',
    'net',
    'nhs',
    'nic',
    'nom',
    'or',
    'org',
    'plc',
    'sch',
]);
/**
 * Shared-hosting suffixes whose tenants get sibling subdomains
 * (`alice.github.io`, `bob.github.io`), plus Google first-party and internal
 * domains whose subdomains are separate apps with separate data. Every host
 * under one is its own site.
 */
exports.SHARED_HOSTING_SUFFIXES = [
    'amazonaws.com',
    'appspot.com',
    'azureedge.net',
    'azurestaticapps.net',
    'azurewebsites.net',
    'blob.core.windows.net',
    'blogspot.com',
    'cloud.goog',
    'cloudapp.net',
    'cloudflareworkers.com',
    'cloudfront.net',
    'cloudfunctions.net',
    'codesandbox.io',
    'corp.goog',
    'csb.app',
    'deno.dev',
    'firebaseapp.com',
    'firebaseio.com',
    'fly.dev',
    'framer.app',
    'github.io',
    'githubusercontent.com',
    'gitlab.io',
    'gitpod.io',
    'glitch.me',
    'google.com',
    'googleplex.com',
    'googlers.com',
    'googleusercontent.com',
    'herokuapp.com',
    'hf.space',
    'myshopify.com',
    'netlify.app',
    'ngrok-free.app',
    'ngrok.io',
    'notion.site',
    'ondigitalocean.app',
    'onrender.com',
    'pages.dev',
    'readthedocs.io',
    'repl.co',
    'replit.dev',
    'run.app',
    'sharepoint.com',
    'stackblitz.io',
    'streamlit.app',
    'substack.com',
    'surge.sh',
    'translate.goog',
    'trycloudflare.com',
    'vercel.app',
    'web.app',
    'webcontainer.io',
    'webflow.io',
    'wixsite.com',
    'wordpress.com',
    'workers.dev',
];
/** US state, district, and territory postal codes under `.us`. */
const US_STATE_CODES = new Set([
    'ak',
    'al',
    'ar',
    'as',
    'az',
    'ca',
    'co',
    'ct',
    'dc',
    'de',
    'fl',
    'ga',
    'gu',
    'hi',
    'ia',
    'id',
    'il',
    'in',
    'ks',
    'ky',
    'la',
    'ma',
    'md',
    'me',
    'mi',
    'mn',
    'mo',
    'mp',
    'ms',
    'mt',
    'nc',
    'nd',
    'ne',
    'nh',
    'nj',
    'nm',
    'nv',
    'ny',
    'oh',
    'ok',
    'or',
    'pa',
    'pr',
    'ri',
    'sc',
    'sd',
    'tn',
    'tx',
    'ut',
    'va',
    'vi',
    'vt',
    'wa',
    'wi',
    'wv',
    'wy',
]);
/** Public locality third-level labels under `<state>.us`. */
const US_LOCALITIES = new Set([
    'cc',
    'cog',
    'dst',
    'k12',
    'lib',
    'state',
    'tec',
]);
/**
 * Three-label public suffixes whose direct children are independent sites
 * (`visas-immigration.service.gov.uk` vs. `tax.service.gov.uk`), keeping four
 * labels so sibling services are not batched together while a service's own
 * subdomains (`www.tax.service.gov.uk` -> `tax.service.gov.uk`) stay grouped.
 */
const THREE_LABEL_PUBLIC_SUFFIXES = new Set([
    'service.gov.uk',
]);
/** Computes the registrable domain for a canonical, lowercase, non-IP host. */
function extractRegistrableDomain(host) {
    const labels = host.split('.');
    if (labels.length <= 2 ||
        exports.SHARED_HOSTING_SUFFIXES.some((x) => host === x || host.endsWith(`.${x}`))) {
        return host;
    }
    const n = labels.length;
    const tld = labels[n - 1];
    const sld = labels[n - 2];
    if (tld === 'us' && US_STATE_CODES.has(sld)) {
        const third = labels[n - 3];
        if (US_LOCALITIES.has(third)) {
            if (n >= 4 && third === 'k12' && labels[n - 4] === 'pvt') {
                return n >= 5 ? labels.slice(-5).join('.') : host;
            }
            return n >= 4 ? labels.slice(-4).join('.') : host;
        }
        return labels.slice(-3).join('.');
    }
    const lastThree = `${labels[n - 3]}.${sld}.${tld}`;
    if (THREE_LABEL_PUBLIC_SUFFIXES.has(lastThree)) {
        return n >= 4 ? labels.slice(-4).join('.') : host;
    }
    const lastTwo = `${sld}.${tld}`;
    return exports.MULTI_LABEL_PUBLIC_SUFFIXES.has(lastTwo) ||
        (tld.length === 2 && exports.CC_GENERIC_SECOND_LEVELS.has(sld))
        ? labels.slice(-3).join('.')
        : lastTwo;
}
