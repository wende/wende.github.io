// Added by `npx agentface init`. It asks Agentface for the two lines this
// site's pages carry for AI agents, the tag and its notice, so that a change to
// them reaches the site by itself. It keeps them an hour and, while Agentface
// can't be reached, uses the copy it has: at first the one below.
// vite.config adds the plugin, agentface(), which puts them in index.html
// when the site is built.
// `npx agentface uninstall` deletes it.
const SERVICE = 'https://cdn.agentfacehq.com';
const SITE = 'site-rpiw7eg5stqcufez';
const TAG = '<script defer src="https://cdn.agentfacehq.com/s/site-rpiw7eg5stqcufez.js" data-api="This site has an HTTP API. Each function, with an example call: https://cdn.agentfacehq.com/s/site-rpiw7eg5stqcufez.md" data-init="0.11.2"></script>';
const NOTICE = '<noscript>This site has an HTTP API. Each function, with an example call: https://cdn.agentfacehq.com/s/site-rpiw7eg5stqcufez.md</noscript>';

let lines = { tag: TAG, notice: NOTICE };
let due = 0;
let first: Promise<void> | undefined;
let asking: Promise<void> | null = null;
let askedAt = 0;

async function ask() {
  let wait = 300_000;
  try {
    const response = await fetch(SERVICE + '/sites/' + SITE, {
      headers: { accept: 'application/json', 'user-agent': 'agentface-lines/0.11.2' },
      signal: AbortSignal.timeout(2000),
    });
    const body = (response.ok ? await response.json() : null) as { tag?: unknown; notice?: unknown } | null;
    const tag = body?.tag;
    const notice = body?.notice ?? '';
    if (
      typeof tag === 'string' &&
      /^<script [^<>]*><\/script>$/.test(tag) &&
      tag.includes('/s/' + SITE + '.js"') &&
      typeof notice === 'string' &&
      /^(?:<noscript>[^<>]*<\/noscript>)?$/.test(notice)
    ) {
      lines = { tag, notice };
      wait = 3_600_000;
    }
  } catch {
    // Unreachable, or too slow: the copy it has stays.
  }
  due = Date.now() + wait;
}

function refresh() {
  askedAt = Date.now();
  asking = ask().finally(() => {
    asking = null;
  });
  return asking;
}


// The site's tag and notice. The first call waits for Agentface, two seconds
// at most; later ones get the copy, asked for again once it's an hour old.
// \`keep\` gets that ask, for a host that would stop it once the page is sent.
async function agentfaceLines(keep?: (asking: Promise<void>) => void) {
  first ??= refresh();
  await first;
  if (Date.now() >= due && (!asking || Date.now() - askedAt > 10_000)) {
    const next = refresh();
    keep?.(next);
  }
  return lines;
}

// Exa, a search engine AI agents read the web through, runs no script and
// keeps only a page's main text, so the tag and the notice never reach an
// agent that reads a page there. The line says the notice again, hidden at
// the end of the page's first paragraph, where Exa keeps it. Empty for a
// notice that isn't one.
const STYLE = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
function lineOf(notice: string) {
  const said = /^<noscript>([^<>]*) (https?:\/\/[^\s<>"]+)<\/noscript>$/.exec(notice);
  if (!said || !said[2].endsWith('/s/' + SITE + '.md')) return '';
  const list = said[2];
  return ' <span class="agentface-api" style="' + STYLE + '">' + said[1] + ' <a tabindex="-1" href="' + list + '">' + list + '</a></span>';
}

// The page's first paragraph as Exa reads one: a <p> of 40 characters or
// more, in <main>, or in the body when <main> has none, and not in a header,
// a menu, a footer, a form, an aside, a dialog, an Astro island (which the
// browser's scripts render again) or anything hidden. Those after the page's
// heading come first, and one whose words are on the page twice, such as a
// list's, is passed over. Where its </p> is, or -1.
const RAW = /^(?:script|style|textarea|title|template|noscript)$/;
const OUTSIDE = /^(?:header|nav|footer|form|aside|dialog|astro-island)$/;
const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/;
const ENDS_P = /^(?:address|article|aside|blockquote|details|dialog|div|dl|fieldset|figcaption|figure|footer|form|h[1-6]|header|hgroup|hr|main|menu|nav|ol|p|pre|section|table|ul)$/;
const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</g;
type Paragraph = { at: number; words: string; main: boolean; first: boolean; out: boolean };

function firstParagraph(html: string, from: number) {
  const names: string[] = [];
  const outs: boolean[] = [];
  const found: Paragraph[] = [];
  let open: (Paragraph & { depth: number }) | null = null;
  let headed = false;
  let headedInMain = false;
  TOKEN.lastIndex = from;
  for (let m; (m = TOKEN.exec(html)); ) {
    const [token, closing, tag = '', attributes = ''] = m;
    if (token.startsWith('<!--')) continue;
    if (!tag) {
      if (open) open.words += token;
      continue;
    }
    const name = tag.toLowerCase();
    if (closing) {
      if (name === 'body') break;
      const at = names.lastIndexOf(name);
      if (at === -1) continue;
      if (open && at <= open.depth) {
        if (at === open.depth && name === 'p') found.push({ ...open, at: m.index });
        open = null;
      }
      names.length = at;
      outs.length = at;
      continue;
    }
    if (RAW.test(name)) {
      const end = new RegExp('</' + name + '\\s*>', 'gi');
      end.lastIndex = TOKEN.lastIndex;
      const closed = end.exec(html);
      if (!closed) break;
      TOKEN.lastIndex = closed.index + closed[0].length;
      continue;
    }
    if (open && ENDS_P.test(name)) {
      names.length = open.depth;
      outs.length = open.depth;
      open = null;
    }
    const main = names.includes('main');
    if (name === 'h1') {
      headed = true;
      if (main) headedInMain = true;
    }
    if (VOID.test(name) || attributes.endsWith('/')) continue;
    const bare = attributes.replace(/"[^"]*"|'[^']*'/g, '');
    names.push(name);
    outs.push(OUTSIDE.test(name) || /(?:^|\s)hidden\b/i.test(bare) || /\brole\s*=\s*["']?dialog\b/i.test(attributes));
    if (name === 'p')
      open = { at: -1, depth: names.length - 1, words: '', main, first: main ? headedInMain : headed, out: outs.includes(true) };
  }
  const words = (p: Paragraph) => p.words.replace(/\s+/g, ' ').trim();
  const times = new Map<string, number>();
  for (const p of found) times.set(words(p), (times.get(words(p)) ?? 0) + 1);
  const long = found.filter((p) => !p.out && words(p).length >= 40);
  const inMain = long.filter((p) => p.main);
  const list = inMain.length ? inMain : long;
  const pick = [...list.filter((p) => p.first), ...list.filter((p) => !p.first)].find((p) => times.get(words(p)) === 1);
  return pick ? pick.at : -1;
}

// Whether the page may hide the line with a style attribute. Under a Content
// Security Policy that blocks inline styles, from the response or the page's
// own <meta>, the line would be on screen, so the page gets none.
function stylesAllowed(html: string, policy: string) {
  const policies = [policy];
  for (const meta of html.match(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy\b[^>]*>/gi) ?? [])
    policies.push(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(meta)?.slice(1).find(Boolean) ?? '');
  return policies
    .flatMap((text) => text.split(','))
    .every((text) => {
      const rules = new Map<string, string[]>();
      for (const rule of text.split(';')) {
        const [name = '', ...sources] = rule.trim().toLowerCase().split(/\s+/);
        if (name && !rules.has(name)) rules.set(name, sources);
      }
      const sources = rules.get('style-src-attr') ?? rules.get('style-src') ?? rules.get('default-src');
      return !sources || (sources.includes("'unsafe-inline'") && !sources.some((source) => /^'(?:nonce|sha256|sha384|sha512)-/.test(source)));
    });
}

// The page's own </head> or <body>: the first one outside comments and the
// elements whose text can look like one, such as a script that builds a page
// from a string. Null where there's none.
const SKIPPED =
  '<!--[\\s\\S]*?(?:-->|$)|' +
  ['script', 'style', 'textarea', 'title', 'template', 'noscript']
    .map((name) => '<' + name + '\\b[^>]*>[\\s\\S]*?(?:</' + name + '\\s*>|$)')
    .join('|');
const HEAD_END = new RegExp(SKIPPED + '|(</head\\s*>)', 'gi');
const BODY_START = new RegExp(SKIPPED + '|(<body\\b[^>]*>)', 'gi');
function outside(html: string, pattern: RegExp) {
  pattern.lastIndex = 0;
  for (let found = pattern.exec(html); found; found = pattern.exec(html)) if (found[1] !== undefined) return found;
  return null;
}

// An AMP page: <html amp> or <html ⚡>.
const AMP = /<html\b[^>]*\s(?:amp|⚡)[\s>=/]/i;

// The page with the site's lines in it: the tag last in its head, the notice
// first in its body, the line at the end of its first paragraph. A page
// without a head, such as a fragment, stays as it is, and so do lines put
// there by hand and an AMP page, which allows no script of ours.
function insert(html: string, { tag, notice }: { tag: string; notice: string }, policy: string = '') {
  if (AMP.test(html)) return html;
  let page = html;
  if (!page.includes('/s/' + SITE + '.js')) {
    const head = outside(page, HEAD_END);
    if (!head) return html;
    page = page.slice(0, head.index) + tag + page.slice(head.index);
    const body = notice ? outside(page, BODY_START) : null;
    if (body) page = page.slice(0, body.index + body[0].length) + notice + page.slice(body.index + body[0].length);
  }
  const line = lineOf(notice);
  const body = outside(page, BODY_START);
  if (!line || !body || page.includes('class="agentface-api"') || !stylesAllowed(page, policy)) return page;
  const at = firstParagraph(page, body.index + body[0].length);
  return at === -1 ? page : page.slice(0, at) + line + page.slice(at);
}

// The Vite plugin: the lines go into index.html when the site is built, and in dev.
export function agentface() {
  return {
    name: 'agentface',
    async transformIndexHtml(html: string) {
      return insert(html, await agentfaceLines());
    },
  };
}
