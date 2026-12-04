// A small Markdown renderer for chat answers. It builds React elements (never
// HTML strings), covers what the bot writes — paragraphs, bold, italics, links,
// inline code, lists, code blocks, quotes, small headings — and copes with
// half-written input while an answer is streaming.

import React from 'react';

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; level: number; text: string }
  | { type: 'ul' | 'ol'; items: string[]; start?: number }
  | { type: 'code'; lang: string; text: string; open: boolean }
  | { type: 'quote'; text: string }
  | { type: 'hr' };

const FENCE = /^\s*(```|~~~)\s*([\w+-]*)\s*$/;
const UL = /^\s*[-*+]\s+(.*)$/;
const OL = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const H = /^(#{1,6})\s+(.*)$/;
const HR = /^\s*([-*_])(\s*\1){2,}\s*$/;

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(FENCE);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*(```|~~~)\s*$/.test(lines[i])) body.push(lines[i++]);
      const open = i >= lines.length;
      i++;
      blocks.push({ type: 'code', lang: fence[2], text: body.join('\n'), open });
      continue;
    }
    if (!line.trim()) { i++; continue; }
    if (HR.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }
    const h = line.match(H);
    if (h) { blocks.push({ type: 'h', level: h[1].length, text: h[2] }); i++; continue; }
    if (UL.test(line) || OL.test(line)) {
      const ordered = !UL.test(line);
      const items: string[] = [];
      const start = ordered ? Number(line.match(OL)![1]) : undefined;
      while (i < lines.length && lines[i].trim()) {
        const m = ordered ? lines[i].match(OL) : lines[i].match(UL);
        if (m) items.push(ordered ? m[2] : m[1]);
        else if (/^\s{2,}\S/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i].trim();
        else break;
        i++;
      }
      // A blank line between items keeps the same list going.
      while (i + 1 < lines.length && !lines[i]?.trim() && (ordered ? OL : UL).test(lines[i + 1])) {
        i++;
        const m = ordered ? lines[i].match(OL)! : lines[i].match(UL)!;
        items.push(ordered ? m[2] : m[1]);
        i++;
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items, start });
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push({ type: 'quote', text: body.join('\n') });
      continue;
    }
    const body: string[] = [];
    while (
      i < lines.length && lines[i].trim() &&
      !FENCE.test(lines[i]) && !H.test(lines[i]) && !UL.test(lines[i]) && !OL.test(lines[i]) && !/^\s*>/.test(lines[i])
    ) body.push(lines[i++]);
    blocks.push({ type: 'p', text: body.join('\n') });
  }
  return blocks;
}

/**
 * Make a partial inline string render sensibly: close an open bold, italic or
 * code span so the formatting shows as it arrives, and show an unfinished link
 * as its text until the address is complete.
 */
export function repairPartialInline(text: string): string {
  // A marker that has only just started a span renders as nothing yet.
  let t = text.replace(/(^|\s)[*_`]+$/, '$1');
  // Links: show the text until the address is complete.
  t = t.replace(/\[([^\]]*)\]\([^)]*$/, '$1').replace(/\[([^\]]*)$/, '$1');
  if ((t.match(/`/g) ?? []).length % 2) return t + '`';
  const outside = t.replace(/`[^`]*`/g, '');
  const doubles = (outside.match(/\*\*/g) ?? []).length;
  if (doubles % 2) {
    // "**bold*" is half of the closing "**".
    return t + (/[^*]\*$/.test(t) ? '*' : '**');
  }
  const singles = (outside.replace(/\*\*/g, '').replace(/^\s*\*\s/gm, '').match(/\*/g) ?? []).length;
  if (singles % 2) t = t.replace(/\s+$/, '') + '*';
  return t;
}

const SAFE_URL = /^(https?:\/\/|mailto:|\/|#)/i;

type Inline = React.ReactNode;

// Order matters: code first (its contents are literal), then links, then emphasis.
const INLINE = /(`[^`\n]+`)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([\s\S]+?)\*\*)|(__([\s\S]+?)__)|(\*(?!\s)([\s\S]+?)(?<!\s)\*)|((?<![\w])_(?!\s)([\s\S]+?)(?<!\s)_(?![\w]))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/;

function renderWords(segment: string, keyBase: string, animate: boolean): Inline[] {
  if (!animate) return [segment];
  const tokens = segment.split(/(\s+)/);
  const out: Inline[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx];
    if (!tok) continue;
    if (/^\s+$/.test(tok)) {
      out.push(tok);
    } else {
      out.push(
        <span key={`${keyBase}-w${idx}`} className="chat-word">
          {tok}
        </span>
      );
    }
  }
  return out;
}

export function renderInline(text: string, keyBase = 'i', animate = false): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  let k = 0;
  while (rest) {
    const m = rest.match(INLINE);
    if (!m || m.index === undefined) {
      out.push(...withBreaks(rest, `${keyBase}-${k++}`, animate));
      break;
    }
    if (m.index > 0) {
      out.push(...withBreaks(rest.slice(0, m.index), `${keyBase}-${k++}`, animate));
    }
    const key = `${keyBase}-${k++}`;
    if (m[1]) {
      out.push(
        <code key={key} className={`chat-code${animate ? ' chat-word' : ''}`}>
          {m[1].slice(1, -1)}
        </code>
      );
    } else if (m[2]) {
      out.push(link(m[4], renderInline(m[3], key, animate), key, animate));
    } else if (m[5]) {
      out.push(
        <strong key={key} className="chat-strong">
          {renderInline(m[6], key, animate)}
        </strong>
      );
    } else if (m[7]) {
      out.push(
        <strong key={key} className="chat-strong">
          {renderInline(m[8], key, animate)}
        </strong>
      );
    } else if (m[9]) {
      out.push(<em key={key}>{renderInline(m[10], key, animate)}</em>);
    } else if (m[11]) {
      out.push(<em key={key}>{renderInline(m[12], key, animate)}</em>);
    } else if (m[13]) {
      out.push(link(m[13], m[13], key, animate));
    }
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

function link(href: string, children: React.ReactNode, key: string, animate = false) {
  if (!SAFE_URL.test(href)) return <React.Fragment key={key}>{children}</React.Fragment>;
  const external = /^https?:/i.test(href);
  return (
    <a
      key={key}
      href={href}
      className={`chat-link${animate ? ' chat-word' : ''}`}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
    >
      {children}
    </a>
  );
}

function withBreaks(text: string, key: string, animate = false): Inline[] {
  const parts = text.split('\n');
  return parts.flatMap((p, i) =>
    i === 0
      ? renderWords(p, `${key}-l0`, animate)
      : [<br key={`${key}-br${i}`} />, ...renderWords(p, `${key}-l${i}`, animate)]
  );
}

export const Markdown: React.FC<{
  text: string;
  streaming?: boolean;
  animate?: boolean;
}> = ({ text, streaming, animate = false }) => {
  const blocks = parseBlocks(text);
  const wordFade = animate || Boolean(streaming);
  return (
    <div className="chat-prose">
      {blocks.map((b, idx) => {
        const last = idx === blocks.length - 1;
        const inline = (s: string) =>
          renderInline(streaming && last ? repairPartialInline(s) : s, `b${idx}`, wordFade);
        switch (b.type) {
          case 'p':
            return <p key={idx}>{inline(b.text)}</p>;
          case 'h':
            return (
              <p key={idx} className="chat-h">
                {inline(b.text)}
              </p>
            );
          case 'quote':
            return <blockquote key={idx}>{inline(b.text)}</blockquote>;
          case 'hr':
            return <hr key={idx} />;
          case 'code':
            return (
              <pre
                key={idx}
                data-lang={b.lang || undefined}
                className={wordFade ? 'chat-word' : undefined}
              >
                <code>{b.text}</code>
              </pre>
            );
          case 'ul':
          case 'ol': {
            const Tag = b.type;
            return (
              <Tag key={idx} start={b.type === 'ol' && b.start !== 1 ? b.start : undefined}>
                {b.items.map((item, j) => (
                  <li key={j} className={wordFade ? 'chat-item-enter' : undefined}>
                    {renderInline(
                      streaming && last && j === b.items.length - 1
                        ? repairPartialInline(item)
                        : item,
                      `b${idx}-${j}`,
                      wordFade
                    )}
                  </li>
                ))}
              </Tag>
            );
          }
        }
      })}
    </div>
  );
};
