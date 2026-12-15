'use strict';

// Downloads are deliberately separate from installation. No Antigravity process
// or installed file is touched by this module.
const https = require('https');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { Transform, pipeline: streamPipeline } = require('stream');
const { promisify } = require('util');
const { verifySameOriginAndToken, readJsonBody } = require('./src/http-security');
const { proxyHttpsRequest } = require('./src/proxy-https');
const { normalizeVersion, baseClientVersion, compareNormalizedVersionsDesc } = require('./src/backup-utils');
const pipeline = promisify(streamPipeline);

const REPOSITORY = 'antigravity-cn-community/Antigravity-Chinese-Localization';
const REPO_LOWER = REPOSITORY.toLowerCase();
const API_ROOT = `https://api.github.com/repos/${REPOSITORY}`;
const WEB_ROOT = `https://github.com/${REPOSITORY}`;
const USER_AGENT = 'Antigravity-Chinese-Localization-Console';
const FILE_NAME = 'app.asar.ready';
const META_NAME = 'download.json';
const MAX_ASSET_BYTES = 128 * 1024 * 1024;
const MAX_API_BYTES = 4 * 1024 * 1024;
const MAX_WEB_BYTES = 4 * 1024 * 1024;
const MAX_ERROR_BODY_BYTES = 8 * 1024;
const MAX_SUMS_BYTES = 1024 * 1024;
const MAX_REDIRECTS = 5;
const WEB_FALLBACK_CONCURRENCY = 4;
const CACHE_ID_PATTERN = /^release-[A-Za-z0-9._-]{1,48}-[1-9]\d{0,15}-[a-f0-9]{64}$/;
const ASSET_HOSTS = new Set([
  'github.com', 'api.github.com', 'release-assets.githubusercontent.com',
  'objects.githubusercontent.com', 'github-releases.githubusercontent.com'
]);

function fail(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeGithubToken(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed && /^[\x21-\x7e]+$/.test(trimmed) ? trimmed : '';
}

function formatRateLimitReset(resetHeader) {
  const seconds = Number(resetHeader);
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const date = new Date(seconds * 1000);
  if (!Number.isFinite(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function isRateLimitResponse(code, headers = {}, bodyText = '') {
  if (code === 429) return true;
  if (code !== 403) return false;
  const remaining = headers['x-ratelimit-remaining'];
  if (remaining === '0' || remaining === 0) return true;
  if (headers['retry-after']) return true;
  return /rate\s*limit/i.test(bodyText || '');
}

function buildGitHubHttpError(code, headers = {}, bodyText = '') {
  const rateLimited = isRateLimitResponse(code, headers, bodyText);
  let message = `GitHub 返回 HTTP ${code}`;
  if (rateLimited) {
    const resetTime = formatRateLimitReset(headers['x-ratelimit-reset']);
    message = `GitHub API 触发访问限流（HTTP ${code}${resetTime ? `，预计 ${resetTime} 重置` : ''}），请切换代理节点、配置 GITHUB_TOKEN 或稍后重试`;
  } else if (code === 401) {
    message = 'GitHub API 认证失败（HTTP 401），请检查 GITHUB_TOKEN / GH_TOKEN 是否有效或已过期';
  }
  const error = fail(message);
  error.httpStatus = code;
  error.isRateLimit = rateLimited;
  return error;
}

function shouldFallbackToWeb(error) {
  return Boolean(error && (error.isRateLimit || error.httpStatus === 403 || error.httpStatus === 429));
}

function normalizeDigest(value) {
  const match = typeof value === 'string' && /^sha256:([a-f0-9]{64})$/i.exec(value);
  return match ? match[1].toLowerCase() : null;
}

function makeWebReleaseId(tag) {
  const hex = crypto.createHash('sha256').update(`web-release:${tag}`).digest('hex').slice(0, 12);
  const id = parseInt(hex, 16);
  return Number.isSafeInteger(id) && id > 0 ? id : 1;
}

function decodeEntities(value, allowHtmlNamed = true) {
  if (typeof value !== 'string' || !value) return '';
  const pattern = allowHtmlNamed
    ? /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi
    : /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi;
  return value.replace(pattern, (full, entity) => {
    const lower = entity.toLowerCase();
    switch (lower) {
      case 'amp': return '&';
      case 'lt': return '<';
      case 'gt': return '>';
      case 'quot': return '"';
      case 'apos': return "'";
      case 'nbsp': return ' ';
      default: {
        const codePoint = lower.startsWith('#x')
          ? parseInt(lower.slice(2), 16)
          : parseInt(lower.slice(1), 10);
        if (!Number.isInteger(codePoint) || codePoint <= 0 || codePoint > 0x10ffff ||
            (codePoint >= 0xd800 && codePoint <= 0xdfff)) return full;
        try { return String.fromCodePoint(codePoint); } catch (_) { return full; }
      }
    }
  });
}

function decodeHtmlEntities(value) {
  return decodeEntities(value, true);
}

function decodeXmlText(value) {
  if (typeof value !== 'string' || !value) return '';
  if (!value.includes('<![CDATA[')) return decodeEntities(value, false);
  let out = '';
  let pos = 0;
  while (pos < value.length) {
    const start = value.indexOf('<![CDATA[', pos);
    if (start === -1) {
      out += decodeEntities(value.slice(pos), false);
      break;
    }
    if (start > pos) {
      out += decodeEntities(value.slice(pos, start), false);
    }
    const end = value.indexOf(']]>', start + 9);
    if (end === -1) {
      out += value.slice(start + 9);
      break;
    }
    out += value.slice(start + 9, end);
    pos = end + 3;
  }
  return out;
}

function resolveMarkdownLinkHref(rawHref) {
  if (typeof rawHref !== 'string' || !rawHref) return '';
  let href = decodeHtmlEntities(rawHref).trim();
  if (!href) return '';
  if (href.startsWith('/') && !href.startsWith('//')) {
    href = `https://github.com${href}`;
  }
  if (!/^https?:\/\/[^\s<>"'`\u0000-\u001f]+$/i.test(href)) return '';
  return href;
}

function wrapInlineMarker(text, marker) {
  if (!text) return '';
  const leadMatch = /^(\s*)/.exec(text);
  const trailMatch = /(\s*)$/.exec(text);
  const lead = leadMatch ? leadMatch[1] : '';
  const trail = trailMatch ? trailMatch[1] : '';
  const core = text.slice(lead.length, text.length - trail.length);
  if (!core) return text;
  return `${lead}${marker}${core}${marker}${trail}`;
}

function formatInlineCodeMarkdown(text) {
  if (!text) return '';
  let maxRun = 0;
  const runs = text.match(/`+/g);
  if (runs) {
    for (const r of runs) {
      if (r.length > maxRun) maxRun = r.length;
    }
  }
  const fence = '`'.repeat(maxRun + 1);
  const needsPad = text.startsWith('`') || text.endsWith('`') || (maxRun > 0 && text.trim() === '');
  return needsPad ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

function formatFencedCodeMarkdown(text) {
  const cleaned = String(text || '').replace(/^\n+|\n+$/g, '');
  let maxRun = 2;
  const runs = cleaned.match(/`{3,}/g);
  if (runs) {
    for (const r of runs) {
      if (r.length > maxRun) maxRun = r.length;
    }
  }
  const fence = '`'.repeat(maxRun + 1);
  return `\n\n${fence}\n${cleaned}\n${fence}\n\n`;
}

function htmlToMarkdown(html) {
  if (typeof html !== 'string' || !html) return '';
  const stack = [{ kind: 'root', text: '' }];
  const listStack = [];
  const tableStack = [];
  let skipDepth = 0;
  let preDepth = 0;

  const topFrame = () => stack[stack.length - 1];
  const appendText = (chunk) => {
    if (chunk) topFrame().text += chunk;
  };
  const popMatchingFrame = (kind) => {
    for (let i = stack.length - 1; i >= 1; i--) {
      if (stack[i].kind === kind) {
        while (stack.length - 1 > i) {
          const orphan = stack.pop();
          topFrame().text += orphan.text;
        }
        return stack.pop();
      }
    }
    return null;
  };

  const tokenRegex = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z0-9:-]+)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(html)) !== null) {
    if (match.index > lastIndex && skipDepth === 0) {
      const rawText = html.slice(lastIndex, match.index);
      const decoded = decodeHtmlEntities(rawText);
      if (preDepth > 0) {
        appendText(decoded);
      } else {
        const collapsed = decoded.replace(/\r\n?/g, '\n').replace(/[ \t\n]+/g, ' ');
        const cur = topFrame().text;
        if (collapsed === ' ' && (!cur || /[\n ]$/.test(cur))) {
          // Collapse leading/redundant inter-tag whitespace outside <pre>.
        } else {
          appendText(collapsed);
        }
      }
    }
    lastIndex = tokenRegex.lastIndex;

    if (!match[2]) continue; // HTML comment
    const isClose = match[1] === '/';
    const tag = match[2].toLowerCase();
    const attrs = match[3] || '';
    const selfClosing = /\/\s*$/.test(attrs) || tag === 'br' || tag === 'hr' || tag === 'input';

    if (tag === 'script' || tag === 'style') {
      if (!isClose && !selfClosing) skipDepth++;
      else if (isClose && skipDepth > 0) skipDepth--;
      continue;
    }
    if (skipDepth > 0) continue;

    if (!isClose) {
      if (tag === 'br') {
        appendText(tableStack.length ? ' ' : '\n');
        continue;
      }
      if (tag === 'hr') {
        appendText('\n\n---\n\n');
        continue;
      }
      if (tag === 'input') {
        if (/\btype\s*=\s*(?:"checkbox"|'checkbox'|checkbox)/i.test(attrs)) {
          const liFrame = [...stack].reverse().find(f => f.kind === 'li');
          if (liFrame && liFrame.check === null) {
            liFrame.check = /\bchecked\b/i.test(attrs);
          }
        }
        continue;
      }
      if (selfClosing) continue;

      if (tag === 'pre') {
        preDepth++;
        stack.push({ kind: 'pre', text: '' });
      } else if (tag === 'code') {
        if (preDepth === 0) stack.push({ kind: 'code', text: '' });
      } else if (tag === 'strong' || tag === 'b') {
        stack.push({ kind: 'strong', text: '' });
      } else if (tag === 'em' || tag === 'i') {
        stack.push({ kind: 'em', text: '' });
      } else if (tag === 'del' || tag === 's') {
        stack.push({ kind: 'del', text: '' });
      } else if (tag === 'a') {
        const hrefMatch = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
        const rawHref = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '') : '';
        stack.push({ kind: 'a', text: '', href: resolveMarkdownLinkHref(rawHref) });
      } else if (/^h([1-6])$/.test(tag)) {
        stack.push({ kind: tag, level: Number(tag[1]), text: '' });
      } else if (tag === 'blockquote') {
        stack.push({ kind: 'blockquote', text: '' });
      } else if (tag === 'ul' || tag === 'ol') {
        listStack.push({ type: tag, index: 0 });
        stack.push({ kind: tag, text: '' });
      } else if (tag === 'li') {
        const currentList = listStack[listStack.length - 1];
        if (currentList) currentList.index++;
        const marker = currentList && currentList.type === 'ol' ? `${currentList.index}. ` : '- ';
        stack.push({ kind: 'li', depth: Math.max(1, listStack.length), marker, check: null, text: '' });
      } else if (tag === 'table') {
        tableStack.push({ rows: [], currentRow: null, inHeaderSection: false });
        stack.push({ kind: 'table', text: '' });
      } else if (tag === 'thead' && tableStack.length) {
        tableStack[tableStack.length - 1].inHeaderSection = true;
      } else if (tag === 'tbody' && tableStack.length) {
        tableStack[tableStack.length - 1].inHeaderSection = false;
      } else if (tag === 'tr' && tableStack.length) {
        tableStack[tableStack.length - 1].currentRow = { cells: [], isHeader: tableStack[tableStack.length - 1].inHeaderSection };
      } else if ((tag === 'th' || tag === 'td') && tableStack.length) {
        if (tag === 'th' && tableStack[tableStack.length - 1].currentRow) {
          tableStack[tableStack.length - 1].currentRow.isHeader = true;
        }
        stack.push({ kind: tag, text: '' });
      } else if (tag === 'p' || tag === 'div') {
        stack.push({ kind: tag, text: '' });
      }
      continue;
    }

    // Closing tags
    if (tag === 'pre') {
      const frame = popMatchingFrame('pre');
      if (preDepth > 0) preDepth--;
      if (frame) appendText(formatFencedCodeMarkdown(frame.text));
    } else if (tag === 'code') {
      if (preDepth === 0) {
        const frame = popMatchingFrame('code');
        if (frame) appendText(formatInlineCodeMarkdown(frame.text));
      }
    } else if (tag === 'strong' || tag === 'b') {
      const frame = popMatchingFrame('strong');
      if (frame) appendText(wrapInlineMarker(frame.text, '**'));
    } else if (tag === 'em' || tag === 'i') {
      const frame = popMatchingFrame('em');
      if (frame) appendText(wrapInlineMarker(frame.text, '*'));
    } else if (tag === 'del' || tag === 's') {
      const frame = popMatchingFrame('del');
      if (frame) appendText(wrapInlineMarker(frame.text, '~~'));
    } else if (tag === 'a') {
      const frame = popMatchingFrame('a');
      if (frame) {
        const label = frame.text.trim();
        if (frame.href && label) appendText(`[${label}](${frame.href})`);
        else appendText(frame.text);
      }
    } else if (/^h([1-6])$/.test(tag)) {
      const frame = popMatchingFrame(tag);
      if (frame) {
        const headingText = frame.text.trim();
        if (headingText) appendText(`\n\n${'#'.repeat(frame.level)} ${headingText}\n\n`);
      }
    } else if (tag === 'blockquote') {
      const frame = popMatchingFrame('blockquote');
      if (frame) {
        const inner = frame.text.replace(/\r\n?/g, '\n').trim();
        if (inner) {
          const quoted = inner.split('\n').map(line => (line ? `> ${line}` : '>')).join('\n');
          appendText(`\n\n${quoted}\n\n`);
        }
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const frame = popMatchingFrame(tag);
      if (listStack.length) listStack.pop();
      if (frame) {
        const content = frame.text.replace(/^\n+|\n+$/g, '');
        if (content) {
          if (listStack.length > 0) appendText(`\n${content}`);
          else appendText(`\n\n${content}\n\n`);
        }
      }
    } else if (tag === 'li') {
      const frame = popMatchingFrame('li');
      if (frame) {
        const raw = frame.text.replace(/^\n+|\n+$/g, '').trim();
        const indent = '  '.repeat(frame.depth - 1);
        const checkPrefix = frame.check === null ? '' : (frame.check ? '[x] ' : '[ ] ');
        const lines = raw.split('\n');
        const formatted = lines.map((line, idx) => {
          if (idx === 0) return `${indent}${frame.marker}${checkPrefix}${line}`;
          if (/^\s*(?:[-*+]|\d+\.)\s/.test(line)) return line;
          return line.trim() ? `${indent}  ${line.trim()}` : '';
        }).filter((line, idx, arr) => line !== '' || (idx > 0 && idx < arr.length - 1)).join('\n');
        appendText(`${formatted}\n`);
      }
    } else if ((tag === 'th' || tag === 'td') && tableStack.length) {
      const frame = popMatchingFrame(tag);
      const tbl = tableStack[tableStack.length - 1];
      if (frame && tbl.currentRow) {
        const cell = frame.text.replace(/\r\n?/g, ' ').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|');
        tbl.currentRow.cells.push(cell);
      }
    } else if (tag === 'tr' && tableStack.length) {
      const tbl = tableStack[tableStack.length - 1];
      if (tbl.currentRow && tbl.currentRow.cells.length) {
        tbl.rows.push(tbl.currentRow);
      }
      tbl.currentRow = null;
    } else if (tag === 'table') {
      popMatchingFrame('table');
      const tbl = tableStack.pop();
      if (tbl && tbl.rows.length) {
        const colCount = Math.max(...tbl.rows.map(r => r.cells.length));
        const padRow = cells => {
          const out = cells.slice();
          while (out.length < colCount) out.push('');
          return `| ${out.join(' | ')} |`;
        };
        const header = padRow(tbl.rows[0].cells);
        const sep = `| ${Array(colCount).fill('---').join(' | ')} |`;
        const bodyRows = tbl.rows.slice(1).map(r => padRow(r.cells));
        appendText(`\n\n${[header, sep, ...bodyRows].join('\n')}\n\n`);
      }
    } else if (tag === 'p' || tag === 'div') {
      const frame = popMatchingFrame(tag);
      if (frame) {
        const inner = frame.text.trim();
        if (inner) {
          const inCompactContainer = listStack.length > 0 || tableStack.length > 0;
          appendText(inCompactContainer ? `${inner}\n` : `\n\n${inner}\n\n`);
        }
      }
    }
  }

  if (lastIndex < html.length && skipDepth === 0) {
    const tail = decodeHtmlEntities(html.slice(lastIndex));
    appendText(preDepth > 0 ? tail : tail.replace(/\r\n?/g, '\n').replace(/[ \t\n]+/g, ' '));
  }

  while (stack.length > 1) {
    const orphan = stack.pop();
    topFrame().text += orphan.text;
  }

  return stack[0].text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseHumanSize(text) {
  const match = /((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(Bytes|Byte|B|KiB|KB|MiB|MB|GiB|GB)\b/i.exec(text || '');
  if (!match) return 0;
  const amount = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const unit = match[2].toUpperCase();
  const multiplier = (unit === 'GB' || unit === 'GIB') ? 1024 ** 3
    : (unit === 'MB' || unit === 'MIB') ? 1024 ** 2
    : (unit === 'KB' || unit === 'KIB') ? 1024
    : 1;
  return Math.round(amount * multiplier);
}

function parseReleasesAtom(xml) {
  if (typeof xml !== 'string' || !/<entry\b/i.test(xml)) return [];
  const entries = [];
  const entryRegex = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  const tagPrefix = `/${REPO_LOWER}/releases/tag/`;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    let tag = '';
    const linkRegex = /<link\b[^>]*\bhref=(?:"([^"]+)"|'([^']+)')/gi;
    let linkMatch;
    while ((linkMatch = linkRegex.exec(block)) !== null) {
      const rawHref = linkMatch[1] !== undefined ? linkMatch[1] : linkMatch[2];
      let releaseUrl;
      try { releaseUrl = new URL(decodeXmlText(rawHref)); } catch (_) { continue; }
      if (releaseUrl.protocol !== 'https:' || releaseUrl.hostname !== 'github.com') continue;
      const normalizedPathname = releaseUrl.pathname.replace(/\/$/, '');
      if (!normalizedPathname.toLowerCase().startsWith(tagPrefix)) continue;
      const rawTag = normalizedPathname.slice(tagPrefix.length);
      if (!rawTag || rawTag.includes('/')) continue;
      let parsedTag;
      try { parsedTag = decodeURIComponent(rawTag); } catch (_) { continue; }
      if (!parsedTag || parsedTag === '.' || parsedTag === '..' || parsedTag.includes('/') || parsedTag.includes('\\')) continue;
      tag = parsedTag;
      break;
    }
    if (!tag) continue;
    const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(block);
    const updatedMatch = /<updated\b[^>]*>([\s\S]*?)<\/updated>/i.exec(block);
    const contentMatch = /<content\b([^>]*)>([\s\S]*?)<\/content>/i.exec(block);
    const title = titleMatch ? decodeXmlText(titleMatch[1]).trim() : tag;
    const publishedAt = updatedMatch ? decodeXmlText(updatedMatch[1]).trim() : '';
    let body = '';
    if (contentMatch) {
      const attrs = contentMatch[1] || '';
      const typeMatch = /\btype\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
      const contentType = ((typeMatch && (typeMatch[1] || typeMatch[2])) || 'text').trim().toLowerCase();
      const rawContent = contentMatch[2] || '';
      if (contentType === 'html') {
        body = htmlToMarkdown(decodeXmlText(rawContent));
      } else if (contentType === 'xhtml') {
        body = htmlToMarkdown(rawContent);
      } else {
        body = decodeXmlText(rawContent)
          .replace(/\r\n?/g, '\n')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }
    }
    const prerelease = /(?:^|[-._])(?:alpha|beta|rc|pre|preview|canary|dev|nightly)(?:[-._\d]|$)/i.test(tag);
    entries.push({
      id: makeWebReleaseId(tag),
      tag,
      name: title || tag,
      publishedAt,
      prerelease,
      releaseUrl: `${WEB_ROOT}/releases/tag/${encodeURIComponent(tag)}`,
      body
    });
  }
  return entries;
}

function parseExpandedAssetsHtml(html, tag) {
  if (typeof html !== 'string' || !html) return [];
  const assets = [];
  const seen = new Set();
  const downloadPrefixLower = `/${REPO_LOWER}/releases/download/`;
  const rows = html.split(/<li\b/i).slice(1);
  for (const rawRow of rows) {
    const endIdx = rawRow.search(/<\/li\s*>/i);
    const row = endIdx === -1 ? rawRow : rawRow.slice(0, endIdx);
    let matchedUrl = null;
    let name = '';
    const anchorRegex = /<a\b[^>]*\bhref=(?:"([^"]+)"|'([^']+)')/gi;
    let hrefMatch;
    while ((hrefMatch = anchorRegex.exec(row)) !== null) {
      const rawHref = hrefMatch[1] !== undefined ? hrefMatch[1] : hrefMatch[2];
      let url;
      try { url = new URL(decodeHtmlEntities(rawHref), 'https://github.com'); } catch (_) { continue; }
      if (url.protocol !== 'https:' || url.hostname !== 'github.com') continue;
      if (!url.pathname.toLowerCase().startsWith(downloadPrefixLower)) continue;
      const rest = url.pathname.slice(downloadPrefixLower.length);
      const parts = rest.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) continue;
      let rowTag;
      let parsedName;
      try {
        rowTag = decodeURIComponent(parts[0]);
        parsedName = decodeURIComponent(parts[1]);
      } catch (_) { continue; }
      if (rowTag !== tag || !parsedName || parsedName === '.' || parsedName === '..' ||
          parsedName.includes('/') || parsedName.includes('\\')) continue;
      matchedUrl = url;
      name = parsedName;
      break;
    }
    if (!matchedUrl || !name) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    const digestMatch = /(?:^|[^a-f0-9])sha256:([a-f0-9]{64})(?![a-f0-9])/i.exec(row);
    const sizeMatch = />\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:Bytes|Byte|B|KiB|KB|MiB|MB|GiB|GB))\s*</i.exec(row);
    assets.push({
      name,
      size: sizeMatch ? parseHumanSize(sizeMatch[1]) : 0,
      exactSize: false,
      digest: digestMatch ? `sha256:${digestMatch[1].toLowerCase()}` : null,
      browser_download_url: matchedUrl.toString()
    });
  }
  return assets;
}

async function mapWithConcurrency(items, concurrency, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await mapper(items[current], current);
    }
  }));
  return results;
}

function selectAsset(release) {
  const assets = Array.isArray(release.assets) ? release.assets : [];
  return assets.find(asset => asset.name === 'app.asar.ready') ||
    assets.find(asset => asset.name === 'app.asar') || null;
}

function makeCacheId(tag, releaseId, sha256) {
  const safeTag = String(tag || 'version').replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/^\.+|\.+$/g, '').slice(0, 48) || 'version';
  // Prefix avoids Windows reserved device names. Full hashes retain replaced
  // release assets without overwriting an older, completed download.
  return `release-${safeTag}-${releaseId}-${sha256}`;
}

function matchesTargetVersion(release, targetVersion) {
  const normTarget = normalizeVersion(targetVersion);
  if (!normTarget || !release || typeof release.tag !== 'string') return false;
  const normTag = normalizeVersion(release.tag);
  if (!normTag) return false;
  if (normTarget.includes('-')) {
    return normTag === normTarget;
  }
  if (release.prerelease || normTag.includes('-') || !/^\d+(?:\.\d+)*$/.test(normTag)) return false;
  if (normTag === normTarget) return true;
  const targetBase = baseClientVersion(normTarget);
  const tagBase = baseClientVersion(normTag);
  return Boolean(targetBase && tagBase === targetBase && normTag.startsWith(`${normTarget}.`));
}

function createReleaseManager({
  workspaceDir,
  request = proxyHttpsRequest,
  requestTimeoutMs = 20000,
  securityToken,
  writeLock,
  githubToken
} = {}) {
  if (!workspaceDir) throw new Error('workspaceDir is required');
  const workspace = path.resolve(workspaceDir);
  const downloadsDir = path.join(workspace, 'downloads');
  const apiToken = normalizeGithubToken(
    githubToken !== undefined ? githubToken : (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '')
  );
  const listCache = new Map();
  const knownReleasesById = new Map();
  let latestCache = null;
  let writeBusy = false;
  function idleDownloadState() {
    return {
      status: 'idle', releaseId: null, tag: '', filename: FILE_NAME, cacheId: '',
      receivedBytes: 0, totalBytes: 0, percent: 0, path: '', error: '',
      sha256: '', verified: false
    };
  }
  let download = idleDownloadState();

  function rememberRelease(releaseId, info) {
    if (!Number.isSafeInteger(releaseId) || releaseId <= 0 || !info || !info.tag) return;
    if (knownReleasesById.has(releaseId)) knownReleasesById.delete(releaseId);
    knownReleasesById.set(releaseId, info);
    if (knownReleasesById.size > 200) {
      knownReleasesById.delete(knownReleasesById.keys().next().value);
    }
  }

  function send(res, statusCode, data) {
    if (res.destroyed || res.writableEnded) return;
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }

  function validateUrl(input, mode = 'asset') {
    const resolvedMode = mode === true ? 'api' : mode === false ? 'asset' : mode;
    let url;
    try { url = new URL(input); } catch (_) { throw fail('下载地址无效'); }
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
      throw fail('只允许 HTTPS GitHub 下载地址');
    }
    const pathnameLower = url.pathname.toLowerCase();
    if (resolvedMode === 'api') {
      if (url.hostname !== 'api.github.com' || !pathnameLower.startsWith(`/repos/${REPO_LOWER}/`)) {
        throw fail('GitHub API 地址不属于指定仓库');
      }
    } else if (resolvedMode === 'web') {
      const allowedWeb = url.hostname === 'github.com' && (
        pathnameLower === `/${REPO_LOWER}/releases.atom` ||
        pathnameLower === `/${REPO_LOWER}/releases/latest` ||
        pathnameLower.startsWith(`/${REPO_LOWER}/releases/expanded_assets/`) ||
        pathnameLower.startsWith(`/${REPO_LOWER}/releases/tag/`)
      );
      if (!allowedWeb) {
        throw fail('GitHub 网页发布地址不属于指定仓库');
      }
    } else if (!ASSET_HOSTS.has(url.hostname)) {
      throw fail('下载重定向到了不允许的主机');
    }
    return url;
  }

  function assetUrl(asset) {
    const url = validateUrl(asset && asset.browser_download_url, 'asset');
    if (url.hostname !== 'github.com' || !url.pathname.toLowerCase().startsWith(`/${REPO_LOWER}/releases/download/`)) {
      throw fail('发布资产地址不属于指定仓库');
    }
    return url;
  }

  function openResponse(input, { isApi = false, kind, followRedirects = true, redirects = 0, useToken = true } = {}) {
    const mode = kind || (isApi ? 'api' : 'asset');
    const url = validateUrl(input, mode);
    return new Promise((resolve, reject) => {
      let settled = false;
      const doneResolve = value => { if (!settled) { settled = true; resolve(value); } };
      const doneReject = error => { if (!settled) { settled = true; reject(error); } };
      let req;
      try {
        // Explicitly enforce rejectUnauthorized: true on HTTPS requests so host
        // NODE_TLS_REJECT_UNAUTHORIZED=0 cannot weaken GitHub TLS verification [C-09].
        const headers = {
          'User-Agent': USER_AGENT,
          Accept: mode === 'api'
            ? 'application/vnd.github+json'
            : mode === 'web'
              ? 'application/atom+xml, text/html, */*;q=0.8'
              : 'application/octet-stream'
        };
        if (useToken && mode === 'api' && url.hostname === 'api.github.com' && apiToken) {
          headers.Authorization = `Bearer ${apiToken}`;
        }
        const requestOptions = { headers, timeout: requestTimeoutMs };
        if (url.protocol === 'https:') {
          requestOptions.rejectUnauthorized = true;
        }
        let activeRes = null;
        const abortWith = (err) => {
          if (activeRes && !activeRes._agAbortError) {
            activeRes._agAbortError = err;
            try { activeRes.destroy(err); } catch (_) {}
          }
          req.destroy(err);
        };
        req = request(url, requestOptions, res => {
          const code = res.statusCode || 0;
          if ([301, 302, 303, 307, 308].includes(code)) {
            res.on('error', () => {});
            res.resume();
            if (!followRedirects) {
              doneResolve({ redirectStatus: code, location: res.headers.location || '', headers: res.headers });
              return;
            }
            if (redirects >= MAX_REDIRECTS || !res.headers.location) {
              doneReject(fail('GitHub 下载重定向次数过多或地址缺失'));
              return;
            }
            try {
              const next = validateUrl(new URL(res.headers.location, url), mode);
              doneResolve(openResponse(next, { kind: mode, followRedirects, redirects: redirects + 1, useToken }));
            } catch (error) { doneReject(error); }
            return;
          }
          if (code < 200 || code >= 300) {
            if (mode === 'api' && (code === 403 || code === 429)) {
              activeRes = res;
              const chunks = [];
              let size = 0;
              let finished = false;
              const finalizeError = () => {
                if (finished) return;
                finished = true;
                const bodyText = Buffer.concat(chunks).toString('utf8');
                doneReject(buildGitHubHttpError(code, res.headers, bodyText));
              };
              res.on('data', chunk => {
                if (finished) return;
                if (size < MAX_ERROR_BODY_BYTES) {
                  const remaining = MAX_ERROR_BODY_BYTES - size;
                  const slice = chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
                  chunks.push(slice);
                  size += slice.length;
                }
                if (size >= MAX_ERROR_BODY_BYTES) {
                  finalizeError();
                  try { res.destroy(); } catch (_) {}
                }
              });
              res.once('end', finalizeError);
              res.once('close', finalizeError);
              res.once('error', () => finalizeError());
              return;
            }
            res.on('error', () => {});
            res.resume();
            doneReject(buildGitHubHttpError(code, res.headers, ''));
            return;
          }
          activeRes = res;
          doneResolve(res);
        });
        req.once('error', error => doneReject(error.statusCode ? error : fail(
          (error && error.proxyDiagnostic) || 'GitHub 请求失败或连接中断'
        )));
        req.setTimeout(requestTimeoutMs, () => abortWith(fail('GitHub 请求超时')));
        const deadline = setTimeout(() => abortWith(fail('GitHub 请求超过最大时限')), 5 * 60 * 1000);
        deadline.unref();
        req.once('close', () => clearTimeout(deadline));
        req.end();
      } catch (error) { doneReject(error); }
    });
  }

  async function readBuffer(url, maxBytes, mode = 'asset', { useToken = true } = {}) {
    const res = await openResponse(url, { kind: mode === true ? 'api' : mode === false ? 'asset' : mode, useToken });
    if (Number(res.headers['content-length']) > maxBytes) {
      res.destroy();
      throw fail('GitHub 响应超过允许大小');
    }
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of res) {
        size += chunk.length;
        if (size > maxBytes) {
          res.destroy();
          throw fail('GitHub 响应超过允许大小');
        }
        chunks.push(chunk);
      }
    } catch (readError) {
      if (res && res._agAbortError) throw res._agAbortError;
      throw readError;
    }
    return { buffer: Buffer.concat(chunks), headers: res.headers };
  }

  async function readApi(url) {
    let result;
    try {
      result = await readBuffer(url, MAX_API_BYTES, 'api', { useToken: true });
    } catch (error) {
      if (apiToken && error && error.httpStatus === 401) {
        result = await readBuffer(url, MAX_API_BYTES, 'api', { useToken: false });
      } else {
        throw error;
      }
    }
    try { return { value: JSON.parse(result.buffer.toString('utf8')), headers: result.headers }; }
    catch (_) { throw fail('GitHub 发布数据不是有效 JSON'); }
  }

  async function fetchWebAssetsForTag(tag) {
    const { buffer } = await readBuffer(
      `${WEB_ROOT}/releases/expanded_assets/${encodeURIComponent(tag)}`,
      MAX_WEB_BYTES,
      'web'
    );
    return parseExpandedAssetsHtml(buffer.toString('utf8'), tag);
  }

  async function fetchWebReleaseByTag(tag, releaseId) {
    const assets = await fetchWebAssetsForTag(tag);
    return {
      id: releaseId,
      tag_name: tag,
      name: tag,
      draft: false,
      prerelease: /(?:^|[-._])(?:alpha|beta|rc|pre|preview|canary|dev|nightly)(?:[-._\d]|$)/i.test(tag),
      html_url: `${WEB_ROOT}/releases/tag/${encodeURIComponent(tag)}`,
      body: '',
      assets
    };
  }

  async function findWebTagByReleaseId(releaseId) {
    const { buffer } = await readBuffer(`${WEB_ROOT}/releases.atom`, MAX_WEB_BYTES, 'web');
    const entries = parseReleasesAtom(buffer.toString('utf8'));
    for (const entry of entries) {
      rememberRelease(entry.id, { tag: entry.tag, webFallback: true });
      if (entry.id === releaseId) return entry.tag;
    }
    return null;
  }

  async function listReleasesFromWeb(originalError) {
    const { buffer } = await readBuffer(`${WEB_ROOT}/releases.atom`, MAX_WEB_BYTES, 'web');
    const entries = parseReleasesAtom(buffer.toString('utf8'));
    if (!entries.length) throw originalError;
    let assetFetchErrors = 0;
    const enriched = await mapWithConcurrency(entries, WEB_FALLBACK_CONCURRENCY, async entry => {
      try {
        const assets = await fetchWebAssetsForTag(entry.tag);
        return { entry, assets };
      } catch (_) {
        assetFetchErrors++;
        return { entry, assets: [] };
      }
    });
    if (assetFetchErrors === entries.length) throw originalError;
    const releases = [];
    for (const { entry, assets } of enriched) {
      const asset = selectAsset({ assets });
      if (!asset) continue;
      rememberRelease(entry.id, { tag: entry.tag, webFallback: true });
      releases.push({
        id: entry.id,
        tag: entry.tag,
        name: entry.name,
        publishedAt: entry.publishedAt,
        prerelease: entry.prerelease,
        releaseUrl: entry.releaseUrl,
        body: entry.body,
        asset: { name: asset.name, size: asset.size || 0, sha256: normalizeDigest(asset.digest) }
      });
    }
    if (releases.length === 0 && assetFetchErrors > 0) throw originalError;
    return {
      success: true,
      releases,
      page: 1,
      hasMore: false,
      source: 'web-fallback'
    };
  }

  async function listReleases(page) {
    const cached = listCache.get(page);
    if (cached && cached.expires > Date.now()) return cached.promise;
    const promise = (async () => {
      try {
        const { value, headers } = await readApi(`${API_ROOT}/releases?per_page=20&page=${page}`);
        if (!Array.isArray(value)) throw fail('GitHub 发布列表格式无效');
        const releases = value.filter(release => !release.draft && selectAsset(release))
          .map(release => {
            const asset = selectAsset(release);
            rememberRelease(release.id, { tag: String(release.tag_name || ''), webFallback: false });
            return {
              id: release.id, tag: release.tag_name, name: release.name || release.tag_name,
              publishedAt: release.published_at, prerelease: Boolean(release.prerelease),
              releaseUrl: release.html_url, body: release.body || '',
              asset: { name: asset.name, size: asset.size || 0, sha256: normalizeDigest(asset.digest) }
            };
          });
        return {
          success: true, releases, page,
          hasMore: headers.link ? /rel="next"/.test(headers.link) : value.length === 20
        };
      } catch (error) {
        if (page === 1 && shouldFallbackToWeb(error)) {
          try {
            return await listReleasesFromWeb(error);
          } catch (_) {
            throw error;
          }
        }
        throw error;
      }
    })();
    listCache.set(page, { expires: Date.now() + 30000, promise });
    if (listCache.size > 20) listCache.delete(listCache.keys().next().value);
    try { return await promise; }
    catch (error) {
      const current = listCache.get(page);
      if (current && current.promise === promise) listCache.delete(page);
      throw error;
    }
  }

  async function checkLatestRelease() {
    if (latestCache && latestCache.expires > Date.now()) return latestCache.promise;
    const promise = (async () => {
      try {
        const { value: release } = await readApi(`${API_ROOT}/releases/latest`);
        const tag = String((release && release.tag_name) || '');
        if (!tag) throw fail('GitHub 最新发布数据缺少版本号');
        return {
          tag,
          name: (release && release.name) || tag,
          releaseUrl: (release && release.html_url) || `${WEB_ROOT}/releases/tag/${encodeURIComponent(tag)}`,
          publishedAt: (release && release.published_at) || '',
          body: (release && release.body) || '',
          source: 'api'
        };
      } catch (error) {
        if (!shouldFallbackToWeb(error)) throw error;
        try {
          let currentUrl = `${WEB_ROOT}/releases/latest`;
          const tagPrefixLower = `/${REPO_LOWER}/releases/tag/`;
          const latestPathLower = `/${REPO_LOWER}/releases/latest`;
          let tag = '';
          for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
            const redirect = await openResponse(currentUrl, { kind: 'web', followRedirects: false });
            if (!redirect || !redirect.redirectStatus || !redirect.location) {
              if (redirect && typeof redirect.destroy === 'function') {
                redirect.on('error', () => {});
                redirect.destroy();
              }
              throw error;
            }
            const nextUrl = validateUrl(new URL(redirect.location, currentUrl), 'web');
            const normalizedPathname = nextUrl.pathname.replace(/\/$/, '');
            const lowerPathname = normalizedPathname.toLowerCase();
            if (lowerPathname === latestPathLower) {
              currentUrl = nextUrl.toString();
              continue;
            }
            if (!lowerPathname.startsWith(tagPrefixLower)) throw error;
            const rawTag = normalizedPathname.slice(tagPrefixLower.length);
            if (!rawTag || rawTag.includes('/')) throw error;
            tag = decodeURIComponent(rawTag);
            if (!tag || tag === '.' || tag === '..' || tag.includes('/') || tag.includes('\\')) throw error;
            break;
          }
          if (!tag) throw error;
          return {
            tag,
            name: tag,
            releaseUrl: `${WEB_ROOT}/releases/tag/${encodeURIComponent(tag)}`,
            publishedAt: '',
            body: '',
            source: 'web-fallback'
          };
        } catch (_) {
          throw error;
        }
      }
    })();
    latestCache = { expires: Date.now() + 30000, promise };
    try { return await promise; }
    catch (error) {
      if (latestCache && latestCache.promise === promise) latestCache = null;
      throw error;
    }
  }

  function checkOrigin(req, isStateChanging = false) {
    verifySameOriginAndToken(req, {
      securityToken,
      requireToken: isStateChanging && Boolean(securityToken)
    });
  }

  async function readBody(req) {
    return readJsonBody(req, { maxBytes: 16384, allowEmpty: false });
  }

  function controlledPath(cacheId) {
    if (typeof cacheId !== 'string' || !CACHE_ID_PATTERN.test(cacheId)) throw fail('cacheId 无效', 400);
    const resolved = path.resolve(downloadsDir, cacheId);
    if (path.dirname(resolved) !== downloadsDir) throw fail('缓存路径越界', 400);
    return resolved;
  }

  async function checkDirectory(directory) {
    const stat = await fsp.lstat(directory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw fail('缓存目录不允许使用符号链接', 400);
    const actual = await fsp.realpath(directory);
    const expected = path.join(await fsp.realpath(workspace), path.relative(workspace, directory));
    const normalize = value => process.platform === 'win32' ? value.toLowerCase() : value;
    if (normalize(actual) !== normalize(expected)) throw fail('缓存目录指向工作区之外', 400);
  }

  async function ensureCacheDirectory(cacheId) {
    await fsp.mkdir(downloadsDir, { recursive: true });
    await checkDirectory(downloadsDir);
    const directory = controlledPath(cacheId);
    await fsp.mkdir(directory, { recursive: true });
    await checkDirectory(directory);
    return directory;
  }

  async function regularFile(filePath) {
    try {
      const stat = await fsp.lstat(filePath);
      if (stat.isSymbolicLink() || !stat.isFile()) throw fail('缓存文件不允许使用符号链接或特殊文件', 400);
      return stat;
    } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }

  async function fileHash(filePath) {
    const hash = crypto.createHash('sha256');
    for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
    return hash.digest('hex');
  }

  async function metadataFor(cacheId, allowModified = false) {
    const directory = controlledPath(cacheId);
    await checkDirectory(downloadsDir);
    await checkDirectory(directory);
    const metaPath = path.join(directory, META_NAME);
    const metaStat = await regularFile(metaPath);
    if (!metaStat || metaStat.size > 16384) throw fail('下载缓存元数据不存在或无效', 404);
    let meta;
    try { meta = JSON.parse(await fsp.readFile(metaPath, 'utf8')); }
    catch (_) { throw fail('下载缓存元数据无效', 404); }
    if (meta.format !== 1 || meta.cacheId !== cacheId || meta.filename !== FILE_NAME ||
        !Number.isSafeInteger(meta.releaseId) || meta.releaseId <= 0 ||
        typeof meta.tag !== 'string' || !/^[a-f0-9]{64}$/.test(meta.sha256 || '') ||
        makeCacheId(meta.tag, meta.releaseId, meta.sha256) !== cacheId ||
        !Number.isSafeInteger(meta.size) || meta.size < 1 || meta.size > MAX_ASSET_BYTES ||
        typeof meta.downloadedAt !== 'string' || !Number.isFinite(Date.parse(meta.downloadedAt))) {
      throw fail('下载缓存元数据无效', 404);
    }
    const filePath = path.join(directory, FILE_NAME);
    const fileStat = await regularFile(filePath);
    if (!fileStat || (!allowModified && fileStat.size !== meta.size)) throw fail('缓存文件缺失或大小不匹配', 404);
    return { meta, directory, filePath, metaPath, fileStat };
  }

  async function writeMetadata(directory, meta) {
    const target = path.join(directory, META_NAME);
    const temp = `${target}.part`;
    await regularFile(target);
    if (await regularFile(temp)) await fsp.unlink(temp);
    await fsp.writeFile(temp, JSON.stringify(meta, null, 2), { flag: 'wx' });
    await fsp.rename(temp, target);
  }

  async function expectedHash(release, asset) {
    const digest = normalizeDigest(asset.digest);
    if (digest) return digest;
    const sums = (release.assets || []).find(item => item.name === 'SHA256SUMS.txt');
    if (!sums) throw fail('发布包缺少 SHA256 校验信息，已停止下载');
    const { buffer } = await readBuffer(assetUrl(sums), MAX_SUMS_BYTES);
    const sumsText = buffer.toString('utf8').replace(/^\uFEFF/, '');
    const normalizeSumName = name => name.trim().replace(/^\.\//, '');
    for (const rawLine of sumsText.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const gnu = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line);
      const bsd = /^SHA256\s*\(([^)]+)\)\s*=\s*([a-f0-9]{64})$/i.exec(line);
      if (gnu && normalizeSumName(gnu[2]) === asset.name) return gnu[1].toLowerCase();
      if (bsd && normalizeSumName(bsd[1]) === asset.name) return bsd[2].toLowerCase();
    }
    throw fail('SHA256SUMS.txt 未包含所选资产的有效校验值');
  }

  async function resolveReleaseForDownload(releaseId) {
    const known = knownReleasesById.get(releaseId);
    if (known && known.webFallback && known.tag) {
      try {
        return await fetchWebReleaseByTag(known.tag, releaseId);
      } catch (webError) {
        try {
          const { value: apiRelease } = await readApi(`${API_ROOT}/releases/tags/${encodeURIComponent(known.tag)}`);
          if (apiRelease && !apiRelease.draft) {
            return { ...apiRelease, id: releaseId };
          }
        } catch (_) {}
        throw webError;
      }
    }
    try {
      const { value: release } = await readApi(`${API_ROOT}/releases/${releaseId}`);
      if (release && release.id === releaseId && release.tag_name) {
        rememberRelease(releaseId, { tag: String(release.tag_name), webFallback: false });
      }
      return release;
    } catch (error) {
      const canLookupSyntheticWebId = error && error.httpStatus === 404 && !known;
      if (!shouldFallbackToWeb(error) && !canLookupSyntheticWebId) throw error;
      try {
        const tag = (known && known.tag) || await findWebTagByReleaseId(releaseId);
        if (!tag) throw error;
        return await fetchWebReleaseByTag(tag, releaseId);
      } catch (_) {
        throw error;
      }
    }
  }

  async function downloadRelease(releaseId) {
    let partPath;
    let metaPartPath;
    let finalDownload;
    try {
      const release = await resolveReleaseForDownload(releaseId);
      if (!release || release.id !== releaseId || release.draft) throw fail('所选发布版本不存在或不可下载');
      const asset = selectAsset(release);
      if (!asset) throw fail('此版本没有 app.asar.ready 或 app.asar 资产');
      const hasExactSize = asset.exactSize !== false;
      if (hasExactSize) {
        if (!Number.isSafeInteger(asset.size) || asset.size < 1 || asset.size > MAX_ASSET_BYTES) {
          throw fail('发布资产大小无效或超过 128 MB 限制');
        }
      } else if (asset.size && (!Number.isSafeInteger(asset.size) || asset.size < 0 || asset.size > MAX_ASSET_BYTES)) {
        throw fail('发布资产大小无效或超过 128 MB 限制');
      }
      const url = assetUrl(asset);
      download.tag = String(release.tag_name || '');
      download.totalBytes = asset.size || 0;
      const expected = await expectedHash(release, asset);
      const cacheId = makeCacheId(download.tag, releaseId, expected);
      download.cacheId = cacheId;
      const directory = await ensureCacheDirectory(cacheId);
      const filePath = path.join(directory, FILE_NAME);
      partPath = `${filePath}.part`;
      metaPartPath = path.join(directory, `${META_NAME}.part`);
      const existing = await regularFile(filePath);
      let actual;
      let reused = false;
      const existingSizeValid = existing && existing.size >= 1 && existing.size <= MAX_ASSET_BYTES &&
        (!hasExactSize || existing.size === asset.size);
      if (existingSizeValid && await fileHash(filePath) === expected) {
        actual = expected;
        download.receivedBytes = existing.size;
        download.totalBytes = existing.size;
        reused = true;
      } else {
        if (existing) throw fail('同一缓存目录中的旧文件校验失败；请手动删除该缓存后重试');
        if (await regularFile(partPath)) await fsp.unlink(partPath);
        const response = await openResponse(url);
        const rawContentLength = response.headers['content-length'];
        const contentLength = typeof rawContentLength === 'string' && /^\s*\d+\s*$/.test(rawContentLength)
          ? Number(rawContentLength.trim())
          : (typeof rawContentLength === 'number' && Number.isSafeInteger(rawContentLength) && rawContentLength >= 0 ? rawContentLength : NaN);
        if (Number.isFinite(contentLength) && contentLength > MAX_ASSET_BYTES) {
          response.destroy();
          throw fail('下载文件超过 128 MB 限制');
        }
        const expectedSize = hasExactSize
          ? asset.size
          : (Number.isSafeInteger(contentLength) && contentLength >= 1 ? contentLength : null);
        if (expectedSize) download.totalBytes = expectedSize;
        let progressTotal = expectedSize || (asset.size > 0 ? asset.size : 0);
        if (progressTotal === 0) download.percent = null;
        const hash = crypto.createHash('sha256');
        const meter = new Transform({
          transform(chunk, encoding, callback) {
            download.receivedBytes += chunk.length;
            if (download.receivedBytes > MAX_ASSET_BYTES || (expectedSize && download.receivedBytes > expectedSize)) {
              callback(fail('下载文件超过允许大小或发布资产声明大小'));
              return;
            }
            hash.update(chunk);
            if (!expectedSize && progressTotal > 0 && download.receivedBytes > progressTotal) {
              progressTotal = download.receivedBytes;
              download.totalBytes = download.receivedBytes;
            }
            if (progressTotal > 0) {
              download.percent = Math.min(99, Math.round(download.receivedBytes * 100 / progressTotal));
            } else {
              download.percent = null;
            }
            callback(null, chunk);
          }
        });
        try {
          await pipeline(response, meter, fs.createWriteStream(partPath, { flags: 'wx' }));
        } catch (pipeError) {
          if (response && response._agAbortError) throw response._agAbortError;
          throw pipeError;
        }
        actual = hash.digest('hex');
        if (download.receivedBytes < 1 || (expectedSize && download.receivedBytes !== expectedSize)) {
          throw fail('下载文件不完整，大小与发布资产不符');
        }
        if (actual !== expected) throw fail('SHA256 校验失败，下载文件未保存为可用缓存');
        download.totalBytes = download.receivedBytes;
        await fsp.rename(partPath, filePath);
      }
      let downloadedAt = new Date().toISOString();
      if (reused) {
        try { downloadedAt = (await metadataFor(cacheId)).meta.downloadedAt; } catch (_) {}
      }
      await writeMetadata(directory, {
        format: 1, cacheId, releaseId, tag: download.tag, filename: FILE_NAME,
        size: download.receivedBytes, sha256: actual, downloadedAt
      });
      finalDownload = { ...download, status: 'completed', percent: 100, path: filePath, sha256: actual, verified: true };
    } catch (error) {
      finalDownload = { ...download, status: 'failed', path: '', verified: false, error: error.message || '下载失败' };
    } finally {
      // Only our incomplete staging files are removed. Completed versions remain
      // until the user explicitly deletes a cache entry.
      for (const temporary of [partPath, metaPartPath]) {
        if (!temporary) continue;
        try { if (await regularFile(temporary)) await fsp.unlink(temporary); } catch (_) {}
      }
    }
    download = finalDownload;
  }

  async function listFiles() {
    let entries;
    try { await checkDirectory(downloadsDir); entries = await fsp.readdir(downloadsDir, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
    const files = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || !CACHE_ID_PATTERN.test(entry.name)) continue;
      try {
        const { meta, filePath, fileStat } = await metadataFor(entry.name, true);
        files.push({ cacheId: meta.cacheId, releaseId: meta.releaseId, tag: meta.tag, filename: FILE_NAME,
          size: fileStat.size, modified: fileStat.size !== meta.size,
          path: filePath, sha256: meta.sha256, downloadedAt: meta.downloadedAt });
      } catch (_) { /* Ignore unrelated, incomplete or unsafe directories. */ }
    }
    return files.sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
  }

  async function deleteFile(cacheId) {
    controlledPath(cacheId);
    if (download.status === 'downloading' && download.cacheId === cacheId) throw fail('该缓存正在下载中，暂时不能删除', 409);
    let cached;
    try { cached = await metadataFor(cacheId, true); }
    catch (error) { if (error.code === 'ENOENT') throw fail('缓存不存在', 404); throw error; }
    await fsp.unlink(cached.filePath);
    if (download.cacheId === cacheId && download.status !== 'downloading') {
      download = idleDownloadState();
    }
    const warnings = [];
    try { await fsp.unlink(cached.metaPath); }
    catch (error) { warnings.push(`缓存文件已删除，但元数据清理失败 (${error.code || 'I/O'})`); }
    try { await fsp.rmdir(cached.directory); }
    catch (error) {
      if (!['ENOTEMPTY', 'EEXIST'].includes(error.code)) warnings.push(`缓存文件已删除，但空目录清理失败 (${error.code || 'I/O'})`);
    }
    return warnings.length ? { warning: warnings.join('；') } : {};
  }

  async function withCachedFile(cacheId, operation) {
    controlledPath(cacheId);
    if (download.status === 'downloading' || writeBusy) throw fail('已有下载、安装或缓存操作正在进行', 409);
    writeBusy = true;
    try {
      let cached;
      try { cached = await metadataFor(cacheId); }
      catch (error) { if (error.code === 'ENOENT') throw fail('缓存不存在', 404); throw error; }
      const { meta, filePath, fileStat } = cached;
      if (await fileHash(filePath) !== meta.sha256) throw fail('缓存 SHA256 校验失败，请重新下载后再安装', 400);
      return await operation({ cacheId, releaseId: meta.releaseId, tag: meta.tag, filename: FILE_NAME,
        path: filePath, size: fileStat.size, sha256: meta.sha256 });
    } finally { writeBusy = false; }
  }

  function handleRequest(req, res) {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch (_) { return false; }
    if (!['/api/releases', '/api/release-download', '/api/release-cache'].includes(url.pathname)) return false;
    void (async () => {
      if (url.pathname === '/api/releases' && req.method === 'GET') {
        checkOrigin(req, false);
        const page = Number(url.searchParams.get('page') || '1');
        if (!Number.isSafeInteger(page) || page < 1 || page > 1000) throw fail('page 必须是 1 到 1000 的整数', 400);
        send(res, 200, await listReleases(page));
      } else if (url.pathname === '/api/release-download' && req.method === 'GET') {
        checkOrigin(req, false);
        send(res, 200, { success: true, download });
      } else if (url.pathname === '/api/release-download' && req.method === 'POST') {
        checkOrigin(req, true);
        const { releaseId } = await readBody(req);
        if (!Number.isSafeInteger(releaseId) || releaseId <= 0) throw fail('releaseId 必须是正整数', 400);
        if (download.status === 'downloading' || writeBusy || (writeLock && writeLock.isLocked())) {
          throw fail('已有下载、安装或缓存操作正在进行，请等待完成', 409);
        }
        download = { status: 'downloading', releaseId, tag: '', filename: FILE_NAME, cacheId: '',
          receivedBytes: 0, totalBytes: 0, percent: 0, path: '', error: '', sha256: '', verified: false };
        send(res, 202, { success: true, download });
        void downloadRelease(releaseId);
      } else if (url.pathname === '/api/release-download' && req.method === 'DELETE') {
        checkOrigin(req, true);
        if (download.status === 'downloading') {
          throw fail('下载正在进行中，暂时无法清除当前状态', 409);
        }
        download = idleDownloadState();
        send(res, 200, { success: true, download });
      } else if (url.pathname === '/api/release-cache' && req.method === 'GET') {
        checkOrigin(req, false);
        send(res, 200, { success: true, files: await listFiles() });
      } else if (url.pathname === '/api/release-cache' && req.method === 'DELETE') {
        checkOrigin(req, true);
        const { cacheId } = await readBody(req);
        if (download.status === 'downloading' || writeBusy || (writeLock && writeLock.isLocked())) {
          throw fail('已有下载、安装或缓存操作正在进行，暂时不能删除缓存', 409);
        }
        // Reserve the writer before the first filesystem await, so a concurrent
        // POST cannot reuse a file while this request is deleting it.
        writeBusy = true;
        let result;
        try { result = await deleteFile(cacheId); }
        finally { writeBusy = false; }
        send(res, 200, { success: true, ...result });
      } else {
        throw fail('此接口不支持该请求方法', 405);
      }
    })().catch(error => send(res, error.statusCode || 500, { success: false, error: error.message || '操作失败' }));
    return true;
  }

  async function listReleasesPage(page = 1) {
    const pageNum = Number(page);
    if (!Number.isSafeInteger(pageNum) || pageNum < 1 || pageNum > 1000) {
      throw fail('page 必须是 1 到 1000 的整数', 400);
    }
    return listReleases(pageNum);
  }

  async function downloadReleaseById(releaseId, { ignoreWriteLock = false } = {}) {
    if (!Number.isSafeInteger(releaseId) || releaseId <= 0) {
      throw fail('releaseId 必须是正整数', 400);
    }
    if (download.status === 'downloading' || writeBusy || (!ignoreWriteLock && writeLock && writeLock.isLocked())) {
      throw fail('已有下载、安装或缓存操作正在进行，请等待完成', 409);
    }
    download = {
      status: 'downloading', releaseId, tag: '', filename: FILE_NAME, cacheId: '',
      receivedBytes: 0, totalBytes: 0, percent: 0, path: '', error: '', sha256: '', verified: false
    };
    await downloadRelease(releaseId);
    if (download.status !== 'completed' || !download.verified || !download.cacheId || !download.path) {
      throw fail(download.error || '下载失败');
    }
    return {
      cacheId: download.cacheId,
      releaseId: download.releaseId,
      tag: download.tag,
      filename: download.filename,
      path: download.path,
      size: download.receivedBytes,
      sha256: download.sha256,
      verified: true
    };
  }

  async function fetchReleaseForVersion(targetVersion, { maxPages = 3, ignoreWriteLock = false } = {}) {
    const normTarget = normalizeVersion(targetVersion);
    if (!normTarget) {
      return { found: false, downloaded: false, reason: 'VERSION_UNKNOWN', error: '无法识别客户端版本号' };
    }
    const pageLimit = Math.max(1, Math.min(5, Number.isSafeInteger(maxPages) ? maxPages : 3));
    let matched = null;
    let source = 'api';
    for (let page = 1; page <= pageLimit; page++) {
      const listing = await listReleasesPage(page);
      if (listing && listing.source) source = listing.source;
      const releases = Array.isArray(listing && listing.releases) ? listing.releases : [];
      const pageMatches = releases.filter(release => matchesTargetVersion(release, normTarget));
      if (pageMatches.length > 0) {
        pageMatches.sort((a, b) => compareNormalizedVersionsDesc(normalizeVersion(a.tag), normalizeVersion(b.tag)));
        matched = pageMatches[0];
        break;
      }
      if (!listing || !listing.hasMore) break;
    }
    if (!matched) {
      return { found: false, downloaded: false, reason: 'REMOTE_NOT_FOUND', source };
    }
    const cached = await downloadReleaseById(matched.id, { ignoreWriteLock });
    return {
      found: true,
      downloaded: true,
      source,
      release: matched,
      ...cached
    };
  }

  return {
    handleRequest,
    withCachedFile,
    listFiles,
    listReleases: listReleasesPage,
    downloadReleaseById,
    fetchReleaseForVersion,
    checkLatestRelease
  };
}

module.exports = { createReleaseManager };
