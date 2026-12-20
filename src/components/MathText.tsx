import katex from 'katex';
import React from 'react';

/**
 * Normalizes LaTeX before passing to KaTeX.
 * Automatically transforms \lim_{...} into \lim\limits_{...} as required by §1.3.
 */
export function normalizeTex(tex: string): string {
  return tex.replace(/\\lim(?!\\limits)\s*_/g, '\\lim\\limits_');
}

interface MathProps {
  tex: string;
  display?: boolean;
  className?: string;
}

/**
 * Renders a single KaTeX formula safely.
 * Inline formulas are strictly inside a plain <span> with NO overflow, NO inline-block, NO align-middle.
 * Block formulas are wrapped in an overflow-x: auto container with vertical padding so subscripts never clip.
 */
export const MathFormula: React.FC<MathProps> = ({ tex, display = false, className = '' }) => {
  const normalized = normalizeTex(tex.trim());
  const isBoxedKey = !display && /^\\boxed\{[\s\S]*\}$/.test(normalized);

  let html = '';
  let hasError = false;
  try {
    html = katex.renderToString(normalized, {
      displayMode: display,
      throwOnError: true,
      strict: false,
      trust: false,
    });
  } catch {
    try {
      html = katex.renderToString(normalized, {
        displayMode: display,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      hasError = true;
    }
  }

  if (hasError) {
    return (
      <span
        className={`rounded bg-rose-50 px-1 py-0.5 font-mono text-[0.9em] text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 ${className}`}
      >
        {tex}
      </span>
    );
  }

  if (display) {
    return (
      <div className={`math-block-scroll thin-scroll my-1.5 ${className}`}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
  }

  if (isBoxedKey) {
    return (
      <span
        className={`math-key-token ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // Strictly plain inline span with no overflow / inline-block / align-middle
  return (
    <span
      className={`math-inline ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

// Re-export under requested name <Math /> as well
export { MathFormula as Math };

type Segment =
  | { type: 'text'; value: string }
  | { type: 'inline'; value: string }
  | { type: 'block'; value: string };

/**
 * Splits a single line of text into plain text, inline $...$, and block $$...$$ segments.
 * Respects escaped \$ so dollar signs in prose are preserved.
 */
function parseInlineAndBlock(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let buf = '';

  const flushText = () => {
    if (buf) {
      segments.push({ type: 'text', value: buf });
      buf = '';
    }
  };

  while (i < input.length) {
    // Escaped dollar \$
    if (input[i] === '\\' && input[i + 1] === '$') {
      buf += '$';
      i += 2;
      continue;
    }

    // Block math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        flushText();
        segments.push({ type: 'block', value: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    // Inline math $...$
    if (input[i] === '$') {
      let end = i + 1;
      while (end < input.length) {
        if (input[end] === '\\' && input[end + 1] === '$') {
          end += 2;
          continue;
        }
        if (input[end] === '$') break;
        end++;
      }
      if (end < input.length && input[end] === '$') {
        flushText();
        segments.push({ type: 'inline', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    buf += input[i];
    i++;
  }
  flushText();
  return segments;
}

type BlockNode =
  | { type: 'paragraph'; line: string }
  | { type: 'mathBlock'; tex: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

/**
 * Splits a multiline string into paragraphs, standalone block math nodes,
 * and markdown-style pipe tables (consecutive lines starting with "|").
 * Handles $$...$$ blocks that may span multiple lines.
 */
export function parseRichBlocks(text: string): BlockNode[] {
  const nodes: BlockNode[] = [];
  const rawLines = text.split('\n');
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Pipe table: consecutive lines starting with "|"
    if (trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('|')) {
        tableLines.push(rawLines[i].trim());
        i++;
      }
      const parseCells = (rowStr: string) =>
        rowStr
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseCells(tableLines[0]);
      const dataStart =
        tableLines.length > 1 && /^[\s|:\-]+$/.test(tableLines[1]) ? 2 : 1;
      const rows = tableLines.slice(dataStart).map(parseCells);
      nodes.push({ type: 'table', headers, rows });
      continue;
    }

    // Pure standalone $$...$$ block on one line or spanning multiple lines
    if (trimmed.startsWith('$$')) {
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        nodes.push({ type: 'mathBlock', tex: trimmed.slice(2, -2) });
        i++;
        continue;
      }
      let acc = line;
      i++;
      while (i < rawLines.length && !acc.trim().endsWith('$$')) {
        acc += '\n' + rawLines[i];
        i++;
      }
      const m = acc.trim();
      if (m.startsWith('$$') && m.endsWith('$$') && m.length > 4) {
        nodes.push({ type: 'mathBlock', tex: m.slice(2, -2) });
      } else {
        nodes.push({ type: 'paragraph', line: acc });
      }
      continue;
    }

    nodes.push({ type: 'paragraph', line });
    i++;
  }

  return nodes;
}

/**
 * Renders an inline-or-mixed line of text containing LaTeX $...$ and $$...$$.
 */
export const InlineRichLine: React.FC<{ line: string }> = ({ line }) => {
  const segments = parseInlineAndBlock(line);
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        if (seg.type === 'inline') {
          return <MathFormula key={idx} tex={seg.value} display={false} />;
        }
        return <MathFormula key={idx} tex={seg.value} display={true} />;
      })}
    </>
  );
};

interface RichTextProps {
  text: string;
  className?: string;
  paragraphClassName?: string;
}

/**
 * Main rich math text renderer used throughout the app.
 */
export const RichText: React.FC<RichTextProps> = ({
  text,
  className = '',
  paragraphClassName = '',
}) => {
  const blocks = parseRichBlocks(text);

  return (
    <div className={`space-y-2 leading-[1.7] ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'mathBlock') {
          return <MathFormula key={idx} tex={block.tex} display={true} />;
        }
        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="thin-scroll my-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <table className="w-full min-w-[300px] border-collapse text-left text-sm">
                <thead className="bg-slate-100/90 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-700"
                      >
                        <InlineRichLine line={h} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 align-top">
                          <InlineRichLine line={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <div key={idx} className={`leading-[1.7] ${paragraphClassName}`}>
            <InlineRichLine line={block.line} />
          </div>
        );
      })}
    </div>
  );
};
