import katex from 'katex';
import React, { useMemo } from 'react';
import {
  detectContentLanguages,
  hasRichOrFormula,
  preprocessLatex,
} from '../../utils/formula';

interface FormulaTextProps {
  text: string;
  className?: string;
  /** Enable full block-level Markdown (headings, lists, tables, blockquotes, fenced code/math) */
  block?: boolean;
}

type InlineNode =
  | { type: 'text'; content: string }
  | { type: 'inline-math'; content: string }
  | { type: 'block-math'; content: string }
  | { type: 'code'; content: string }
  | { type: 'link'; label: string; href: string }
  | {
      type: 'bold' | 'italic' | 'underline' | 'strike' | 'highlight' | 'key' | 'note';
      children: InlineNode[];
    };

type BlockNode =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'math'; latex: string }
  | { type: 'code'; lang: string; content: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' };

function renderLatexHtml(expr: string, displayMode: boolean): string {
  try {
    const processed = preprocessLatex(expr);
    return katex.renderToString(processed, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'html',
    });
  } catch {
    return '';
  }
}

function findClosingToken(input: string, fromIdx: number, token: string): number {
  let i = fromIdx;
  while (i <= input.length - token.length) {
    if (input[i] === '\n') return -1;

    if (input[i] === '\\' && i + 1 < input.length) {
      if (input[i + 1] === '(') {
        const end = input.indexOf('\\)', i + 2);
        if (end !== -1) {
          i = end + 2;
          continue;
        }
      }
      if (input[i + 1] === '[') {
        const end = input.indexOf('\\]', i + 2);
        if (end !== -1) {
          i = end + 2;
          continue;
        }
      }
      i += 2;
      continue;
    }

    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        i = end + 2;
        continue;
      }
    }

    if (input[i] === '$') {
      let end = -1;
      for (let j = i + 1; j < input.length; j += 1) {
        if (input[j] === '\\' && j + 1 < input.length) {
          j += 1;
          continue;
        }
        if (input[j] === '\n') break;
        if (input[j] === '$') {
          end = j;
          break;
        }
      }
      if (end !== -1) {
        i = end + 1;
        continue;
      }
    }

    if (input.startsWith(token, i)) {
      return i;
    }

    i += 1;
  }
  return -1;
}

const DOUBLE_DELIMITERS: Array<{
  token: string;
  type: 'bold' | 'underline' | 'strike' | 'highlight' | 'key' | 'note';
}> = [
  { token: '**', type: 'bold' },
  { token: '==', type: 'highlight' },
  { token: '!!', type: 'key' },
  { token: '++', type: 'note' },
  { token: '__', type: 'underline' },
  { token: '~~', type: 'strike' },
];

function parseInlineNodes(input: string, depth = 0): InlineNode[] {
  if (!input) return [];

  const nodes: InlineNode[] = [];
  let i = 0;
  let textBuffer = '';

  const flushText = () => {
    if (textBuffer) {
      nodes.push({ type: 'text', content: textBuffer });
      textBuffer = '';
    }
  };

  while (i < input.length) {
    // Escaped dollar \$
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuffer += '$';
      i += 2;
      continue;
    }

    // Display LaTeX \[...\]
    if (input[i] === '\\' && input[i + 1] === '[') {
      const endIdx = input.indexOf('\\]', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          nodes.push({ type: 'block-math', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
    }

    // Inline LaTeX \(...\)
    if (input[i] === '\\' && input[i + 1] === '(') {
      const endIdx = input.indexOf('\\)', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          nodes.push({ type: 'inline-math', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
    }

    // Display LaTeX $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const endIdx = input.indexOf('$$', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          nodes.push({ type: 'block-math', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
      textBuffer += '$$';
      i += 2;
      continue;
    }

    // Inline LaTeX $...$
    if (input[i] === '$') {
      let endIdx = -1;
      for (let j = i + 1; j < input.length; j += 1) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 1;
          continue;
        }
        if (input[j] === '\n') break;
        if (input[j] === '$') {
          endIdx = j;
          break;
        }
      }
      if (endIdx !== -1) {
        const expr = input.slice(i + 1, endIdx).trim();
        if (expr) {
          flushText();
          nodes.push({ type: 'inline-math', content: expr });
          i = endIdx + 1;
          continue;
        }
      }
      textBuffer += '$';
      i += 1;
      continue;
    }

    // Inline code `...`
    if (input[i] === '`') {
      const endIdx = input.indexOf('`', i + 1);
      if (endIdx > i + 1 && !input.slice(i + 1, endIdx).includes('\n')) {
        flushText();
        nodes.push({ type: 'code', content: input.slice(i + 1, endIdx) });
        i = endIdx + 1;
        continue;
      }
    }

    // Safe Markdown link [label](https://...)
    if (input[i] === '[') {
      const closeBracket = input.indexOf(']', i + 1);
      if (closeBracket > i + 1 && input[closeBracket + 1] === '(') {
        const closeParen = input.indexOf(')', closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const label = input.slice(i + 1, closeBracket);
          const href = input.slice(closeBracket + 2, closeParen).trim();
          if (/^https?:\/\//i.test(href)) {
            flushText();
            nodes.push({ type: 'link', label, href });
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    // Double-character rich formatting delimiters
    if (depth < 2) {
      let matchedDouble = false;
      for (const delim of DOUBLE_DELIMITERS) {
        if (input.startsWith(delim.token, i)) {
          const endIdx = findClosingToken(input, i + delim.token.length, delim.token);
          if (endIdx > i + delim.token.length) {
            const inner = input.slice(i + delim.token.length, endIdx);
            flushText();
            nodes.push({
              type: delim.type,
              children: parseInlineNodes(inner, depth + 1),
            });
            i = endIdx + delim.token.length;
            matchedDouble = true;
            break;
          }
        }
      }
      if (matchedDouble) continue;

      // Single *italic*
      if (input[i] === '*' && input[i + 1] && input[i + 1] !== ' ' && input[i + 1] !== '*') {
        const endIdx = findClosingToken(input, i + 1, '*');
        if (endIdx > i + 1 && input[endIdx - 1] !== ' ') {
          const inner = input.slice(i + 1, endIdx);
          flushText();
          nodes.push({
            type: 'italic',
            children: parseInlineNodes(inner, depth + 1),
          });
          i = endIdx + 1;
          continue;
        }
      }
    }

    textBuffer += input[i];
    i += 1;
  }

  flushText();
  return nodes;
}

function renderInlineNodes(nodes: InlineNode[], keyPrefix = ''): React.ReactNode {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (node.type) {
      case 'text':
        return <React.Fragment key={key}>{node.content}</React.Fragment>;
      case 'block-math': {
        const html = renderLatexHtml(node.content, true);
        return html ? (
          <span
            key={key}
            className="my-1.5 block overflow-x-auto py-0.5 text-center"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <React.Fragment key={key}>{node.content}</React.Fragment>
        );
      }
      case 'inline-math': {
        const html = renderLatexHtml(node.content, false);
        return html ? (
          <span
            key={key}
            className="inline-block align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <React.Fragment key={key}>{node.content}</React.Fragment>
        );
      }
      case 'code':
        return (
          <code
            key={key}
            className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-800"
          >
            {node.content}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-sky-700 underline decoration-sky-400 underline-offset-2 hover:text-sky-900"
          >
            {node.label}
          </a>
        );
      case 'bold':
        return (
          <strong key={key} className="font-bold text-slate-900">
            {renderInlineNodes(node.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderInlineNodes(node.children, key)}
          </em>
        );
      case 'underline':
        return (
          <span
            key={key}
            className="underline decoration-sky-500 decoration-2 underline-offset-2"
          >
            {renderInlineNodes(node.children, key)}
          </span>
        );
      case 'strike':
        return (
          <del key={key} className="text-slate-400 line-through">
            {renderInlineNodes(node.children, key)}
          </del>
        );
      case 'highlight':
        return (
          <mark
            key={key}
            className="rounded-sm bg-amber-200/85 px-1 py-0.5 font-semibold text-slate-900"
          >
            {renderInlineNodes(node.children, key)}
          </mark>
        );
      case 'key':
        return (
          <span
            key={key}
            className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900"
          >
            {renderInlineNodes(node.children, key)}
          </span>
        );
      case 'note':
        return (
          <span
            key={key}
            className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-900"
          >
            {renderInlineNodes(node.children, key)}
          </span>
        );
    }
  });
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed);
}

function parseBlockMarkdown(input: string): BlockNode[] {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code or ```latex / ```math block
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || '').toLowerCase();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing ```
      const content = buf.join('\n').trim();
      if (lang === 'latex' || lang === 'math' || lang === 'tex') {
        blocks.push({ type: 'math', latex: content });
      } else {
        blocks.push({ type: 'code', lang, content });
      }
      continue;
    }

    // Multi-line display math $$ ... $$
    if (trimmed === '$$' || (trimmed.startsWith('$$') && !trimmed.endsWith('$$'))) {
      const buf: string[] = [];
      if (trimmed.length > 2) buf.push(trimmed.slice(2));
      i += 1;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur === '$$') {
          i += 1;
          break;
        }
        if (cur.endsWith('$$')) {
          buf.push(cur.slice(0, -2));
          i += 1;
          break;
        }
        buf.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'math', latex: buf.join('\n').trim() });
      continue;
    }

    // Multi-line display math \[ ... \]
    if (trimmed === '\\[' || (trimmed.startsWith('\\[') && !trimmed.endsWith('\\]'))) {
      const buf: string[] = [];
      if (trimmed.length > 2) buf.push(trimmed.slice(2));
      i += 1;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur === '\\]') {
          i += 1;
          break;
        }
        if (cur.endsWith('\\]')) {
          buf.push(cur.slice(0, -2));
          i += 1;
          break;
        }
        buf.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'math', latex: buf.join('\n').trim() });
      continue;
    }

    // Single-line display math $$...$$ or \[...\]
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      blocks.push({ type: 'math', latex: trimmed.slice(2, -2).trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4) {
      blocks.push({ type: 'math', latex: trimmed.slice(2, -2).trim() });
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings # .. ####
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Markdown Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(rawLine);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: qLines });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (group consecutive normal lines until blank or next block starter)
    const pLines: string[] = [rawLine];
    i += 1;
    while (i < lines.length) {
      const nextTrim = lines[i].trim();
      if (
        !nextTrim ||
        /^#{1,4}\s+/.test(nextTrim) ||
        /^[-*+]\s+/.test(nextTrim) ||
        /^\d+\.\s+/.test(nextTrim) ||
        nextTrim.startsWith('>') ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith('$$') ||
        nextTrim.startsWith('\\[') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrim) ||
        (nextTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: pLines.join('\n') });
  }

  return blocks;
}

/**
 * Renders Vietnamese text seamlessly mixed with Markdown and LaTeX ($...$, $$...$$, \(...\), \[...\], \ce{...}).
 * Set `block={true}` for multi-line lesson content to render headings, lists, tables, blockquotes, and display equations.
 */
export function FormulaText({ text, className, block = false }: FormulaTextProps) {
  const inlineNodes = useMemo(
    () => (block ? [] : parseInlineNodes(text)),
    [text, block]
  );
  const blockNodes = useMemo(
    () => (block ? parseBlockMarkdown(text) : []),
    [text, block]
  );

  if (!text) return null;

  if (!block) {
    if (inlineNodes.length === 1 && inlineNodes[0].type === 'text') {
      return <span className={className}>{text}</span>;
    }
    return <span className={className}>{renderInlineNodes(inlineNodes, 'il')}</span>;
  }

  return (
    <div className={`space-y-2.5 ${className || ''}`}>
      {blockNodes.map((node, idx) => {
        const key = `blk-${idx}`;
        switch (node.type) {
          case 'heading': {
            const sizeClass =
              node.level === 1
                ? 'text-lg font-bold text-slate-900'
                : node.level === 2
                  ? 'text-base font-bold text-slate-900'
                  : 'text-sm font-bold text-slate-800';
            return (
              <div key={key} className={sizeClass}>
                {renderInlineNodes(parseInlineNodes(node.text), key)}
              </div>
            );
          }
          case 'paragraph':
            return (
              <p key={key} className="whitespace-pre-line leading-relaxed">
                {renderInlineNodes(parseInlineNodes(node.text), key)}
              </p>
            );
          case 'math': {
            const html = renderLatexHtml(node.latex, true);
            return html ? (
              <div
                key={key}
                className="overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-center"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <pre
                key={key}
                className="overflow-x-auto rounded-xl bg-slate-100 p-3 font-mono text-xs text-slate-700"
              >
                {node.latex}
              </pre>
            );
          }
          case 'code':
            return (
              <pre
                key={key}
                className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-100"
              >
                <code>{node.content}</code>
              </pre>
            );
          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="rounded-r-xl border-l-4 border-sky-500 bg-sky-50/60 px-3.5 py-2.5 text-slate-800"
              >
                {node.lines.map((line, lIdx) => (
                  <p key={`${key}-${lIdx}`} className="leading-relaxed">
                    {renderInlineNodes(parseInlineNodes(line), `${key}-${lIdx}`)}
                  </p>
                ))}
              </blockquote>
            );
          case 'ul':
            return (
              <ul key={key} className="list-disc space-y-1 pl-5">
                {node.items.map((item, iIdx) => (
                  <li key={`${key}-${iIdx}`} className="leading-relaxed">
                    {renderInlineNodes(parseInlineNodes(item), `${key}-${iIdx}`)}
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key} className="list-decimal space-y-1 pl-5">
                {node.items.map((item, iIdx) => (
                  <li key={`${key}-${iIdx}`} className="leading-relaxed">
                    {renderInlineNodes(parseInlineNodes(item), `${key}-${iIdx}`)}
                  </li>
                ))}
              </ol>
            );
          case 'table':
            return (
              <div key={key} className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-800">
                      {node.headers.map((header, hIdx) => (
                        <th key={`${key}-h-${hIdx}`} className="px-3 py-2">
                          {renderInlineNodes(parseInlineNodes(header), `${key}-h-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {node.rows.map((row, rIdx) => (
                      <tr key={`${key}-r-${rIdx}`}>
                        {node.headers.map((_, cIdx) => (
                          <td key={`${key}-c-${rIdx}-${cIdx}`} className="px-3 py-2 text-slate-700">
                            {renderInlineNodes(
                              parseInlineNodes(row[cIdx] || ''),
                              `${key}-c-${rIdx}-${cIdx}`
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'hr':
            return <hr key={key} className="border-slate-200" />;
        }
      })}
    </div>
  );
}

interface FormulaChipProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Renders a single KaTeX formula preview inside formula toolbar buttons or LaTeX composer.
 */
export function FormulaChip({ latex, displayMode = false, className }: FormulaChipProps) {
  const html = useMemo(() => renderLatexHtml(latex, displayMode), [latex, displayMode]);
  if (!html) {
    return <span className={className}>{latex}</span>;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

interface FormulaPreviewBoxProps {
  value: string;
  className?: string;
}

/**
 * Compact live preview shown beneath an input/textarea whenever Markdown or LaTeX is detected.
 */
export function FormulaPreviewBox({ value, className = '' }: FormulaPreviewBoxProps) {
  if (!hasRichOrFormula(value)) return null;
  const { hasLatex, hasMarkdown } = detectContentLanguages(value);
  const langLabel =
    hasMarkdown && hasLatex ? 'Markdown · LaTeX' : hasLatex ? 'LaTeX' : 'Markdown';

  return (
    <div
      className={`mt-1.5 rounded-xl border border-sky-200/80 bg-sky-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 ${className}`}
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-sky-700">
        <span>Xem trước trực quan</span>
        <span className="font-mono uppercase tracking-wide text-sky-600">{langLabel}</span>
      </div>
      <FormulaText text={value} block className="break-words" />
    </div>
  );
}
