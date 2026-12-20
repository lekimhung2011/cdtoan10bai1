/**
 * Converts LaTeX math expressions and mixed math text into natural English speech
 * for Web Speech API speechSynthesis (strictly obeying prompt §9).
 */

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const DENOM_ORDINAL: Record<number, [string, string]> = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['fourth', 'fourths'],
  5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'],
  7: ['seventh', 'sevenths'],
  8: ['eighth', 'eighths'],
  9: ['ninth', 'ninths'],
  10: ['tenth', 'tenths'],
};

const DIGIT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

function intToWords(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return 'negative ' + intToWords(-n);
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? `${ONES[h]} hundred` : `${ONES[h]} hundred ${intToWords(rem)}`;
  }
  if (n < 1000000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    return rem === 0 ? `${intToWords(th)} thousand` : `${intToWords(th)} thousand ${intToWords(rem)}`;
  }
  return String(n);
}

function decimalToWords(numStr: string): string {
  const clean = numStr.replace(/\{,\}/g, '.').replace(',', '.');
  if (!clean.includes('.')) {
    const v = parseInt(clean, 10);
    return Number.isNaN(v) ? clean : intToWords(v);
  }
  const [intPart, fracPart] = clean.split('.');
  const intW = intPart === '' ? 'zero' : intToWords(parseInt(intPart, 10));
  const fracW = fracPart
    .split('')
    .map((ch) => DIGIT_WORDS[parseInt(ch, 10)] ?? ch)
    .join(' ');
  return `${intW} point ${fracW}`;
}

function extractBraceArg(str: string, startIndex: number): [string, number] | null {
  if (str[startIndex] !== '{') return null;
  let depth = 0;
  let i = startIndex;
  while (i < str.length) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return [str.slice(startIndex + 1, i), i + 1];
      }
    }
    i++;
  }
  return null;
}

function speakSystemArray(content: string): string {
  const rawRows = content
    .split(/\\\\/)
    .map((r) => r.trim())
    .filter(Boolean);

  const ord = ['first equation', 'second equation', 'third equation', 'fourth equation'];
  const rowSpeech = rawRows.map((row, idx) => {
    const cleaned = row
      .split('&')
      .map((cell) => cell.replace(/\\mkern-?\d+mu/g, '').replace(/\{\}/g, '').trim())
      .filter(Boolean)
      .join(' ');
    const label = ord[idx] ?? `equation ${idx + 1}`;
    return `${label}, ${latexToSpeech(cleaned)}`;
  });

  return `the system of equations: ${rowSpeech.join('; ')}`;
}

function speakCases(content: string): string {
  if (content.includes('\\text{if}') || content.includes('\\text{ if }') || content.includes('if ')) {
    const rows = content
      .split(/\\\\/)
      .map((r) => r.trim())
      .filter(Boolean);
    const spoken = rows.map((row) => {
      const parts = row.split('&').map((p) => latexToSpeech(p.trim()));
      return parts.join(' ');
    });
    return `defined piecewise: ${spoken.join('; ')}`;
  }
  return speakSystemArray(content);
}

function speakFraction(numRaw: string, denRaw: string): string {
  const numTrim = numRaw.trim();
  const denTrim = denRaw.trim();
  const numInt = /^-?\d+$/.test(numTrim) ? parseInt(numTrim, 10) : NaN;
  const denInt = /^\d+$/.test(denTrim) ? parseInt(denTrim, 10) : NaN;

  if (!Number.isNaN(numInt) && !Number.isNaN(denInt) && denInt >= 2 && denInt <= 10 && Math.abs(numInt) <= 50) {
    const absN = Math.abs(numInt);
    const sign = numInt < 0 ? 'negative ' : '';
    const [sing, plur] = DENOM_ORDINAL[denInt];
    return `${sign}${intToWords(absN)} ${absN === 1 ? sing : plur}`;
  }
  return `${latexToSpeech(numTrim)} over ${latexToSpeech(denTrim)}`;
}

function replaceCommandWithArg(
  input: string,
  cmd: string,
  replacer: (arg1: string, arg2?: string) => string,
  twoArgs = false
): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input.startsWith(cmd, i)) {
      const afterCmd = input[i + cmd.length];
      // Ensure command boundary (not prefix of a longer command)
      if (afterCmd === '{' || afterCmd === ' ') {
        let pos = i + cmd.length;
        while (input[pos] === ' ') pos++;
        const first = extractBraceArg(input, pos);
        if (first) {
          if (!twoArgs) {
            out += ' ' + replacer(first[0]) + ' ';
            i = first[1];
            continue;
          } else {
            let pos2 = first[1];
            while (input[pos2] === ' ') pos2++;
            const second = extractBraceArg(input, pos2);
            if (second) {
              out += ' ' + replacer(first[0], second[0]) + ' ';
              i = second[1];
              continue;
            }
          }
        }
      }
    }
    out += input[i];
    i++;
  }
  return out;
}

function speakIntervalsAndTriples(s: string): string {
  let out = s;

  // Set-builder notation for triples: \{ (a; b; c) \mid condition \}
  out = out.replace(/\\\{\s*\(([^()]+;[^()]+;[^()]+)\)\s*\\mid\s*([\s\S]*?)\\\}/g, (_m, triple, cond) => {
    const parts = triple.split(';').map((p: string) => latexToSpeech(p.trim()));
    return `the set of all triples ${parts.join(', ')}, such that ${latexToSpeech(cond.trim())}`;
  });

  // General set \{...\}
  out = out.replace(/\\\{([^}]+)\\\}/g, (_m, body) => {
    if (body.includes('\\mid')) {
      const [lhs, rhs] = body.split('\\mid');
      return `the set of ${latexToSpeech(lhs.trim())}, such that ${latexToSpeech(rhs.trim())}`;
    }
    const items = body.split(';').map((x: string) => latexToSpeech(x.trim()));
    return `the set containing ${items.join(' and ')}`;
  });

  // Ordered triples: (a; b; c) with exactly 2 semicolons
  out = out.replace(/\(([^()]+;[^()]+;[^()]+)\)/g, (_m, body) => {
    const parts = body.split(';').map((p: string) => p.trim());
    if (parts.length === 3) {
      return `the ordered triple ${parts.map((p: string) => latexToSpeech(p)).join(', ')}`;
    }
    return body;
  });

  // Intervals: [a; b], (a; b), [a; b), (a; b]
  out = out.replace(/(\[|\()\s*([^()[\];]+);\s*([^()[\];]+)\s*(\]|\))/g, (_m, open, aRaw, bRaw, close) => {
    const a = aRaw.trim();
    const b = bRaw.trim();
    const aSpoken = latexToSpeech(a);
    const bSpoken = latexToSpeech(b);
    const bIsInf = /infinity|\\infty/.test(b) || b.includes('∞');
    const aIsInf = /infinity|\\infty/.test(a) || a.includes('∞');

    if (open === '[' && close === ']') {
      return `the closed interval from ${aSpoken} to ${bSpoken}`;
    }
    if (open === '(' && close === ')') {
      if (aIsInf) return `the interval from ${aSpoken} to ${bSpoken}, excluded`;
      if (bIsInf) return `the interval from ${aSpoken}, excluded, to ${bSpoken}`;
      return `the open interval from ${aSpoken} to ${bSpoken}`;
    }
    if (open === '[' && close === ')') {
      if (bIsInf) return `the interval from ${aSpoken}, included, to ${bSpoken}`;
      return `the interval from ${aSpoken}, included, to ${bSpoken}, excluded`;
    }
    if (open === '(' && close === ']') {
      if (aIsInf) return `the interval from ${aSpoken} to ${bSpoken}, included`;
      return `the interval from ${aSpoken}, excluded, to ${bSpoken}, included`;
    }
    return `from ${aSpoken} to ${bSpoken}`;
  });

  return out;
}

/**
 * Main LaTeX -> English speech converter.
 */
export function latexToSpeech(rawTex: string): string {
  if (!rawTex) return '';
  let s = rawTex.trim();

  // Common calculator special text
  s = s.replace(/No-Solution/gi, 'no solution');
  s = s.replace(/Infinite Sol/gi, 'infinite solutions');

  // Symbols outside LaTeX
  s = s.replace(/✓/g, 'correct');
  s = s.replace(/✗/g, 'incorrect');
  s = s.replace(/•/g, ', ');

  // Remove sizing delimiters and spacing commands
  s = s.replace(/\\left\s*\\\{/g, '\\{');
  s = s.replace(/\\right\s*\\\}/g, '\\}');
  s = s.replace(/\\left\s*\(/g, '(');
  s = s.replace(/\\right\s*\)/g, ')');
  s = s.replace(/\\left\s*\[/g, '[');
  s = s.replace(/\\right\s*\]/g, ']');
  s = s.replace(/\\left\s*\./g, '');
  s = s.replace(/\\right\s*\./g, '');
  s = s.replace(/\\mkern-?\d+mu/g, ' ');
  s = s.replace(/\\quad|\\qquad|\\,|\\;|\\:|\\!/g, ' ');
  s = s.replace(/\\lim\\limits/g, '\\lim');

  // Handle \begin{array}...\end{array} systems first
  s = s.replace(/\\\{\s*\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}/g, (_m, body) =>
    speakSystemArray(body)
  );
  s = s.replace(/\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}/g, (_m, body) =>
    speakSystemArray(body)
  );

  // Handle \begin{cases}...\end{cases}
  s = s.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_m, body) => speakCases(body));

  // Calculator keys \boxed{...}
  s = replaceCommandWithArg(s, '\\boxed', (inner) => {
    const clean = inner.trim();
    if (clean === '\\text{MODE}' || clean === 'MODE') return 'mode';
    if (clean === '(-)') return 'negative';
    if (clean === '=') return 'equals';
    return latexToSpeech(clean);
  });

  // \text{...}
  s = replaceCommandWithArg(s, '\\text', (inner) => inner.trim());

  // \dfrac and \frac
  s = replaceCommandWithArg(s, '\\dfrac', (a, b = '') => speakFraction(a, b), true);
  s = replaceCommandWithArg(s, '\\frac', (a, b = '') => speakFraction(a, b), true);

  // \sqrt{...}
  s = replaceCommandWithArg(s, '\\sqrt', (inner) => `the square root of ${latexToSpeech(inner)}`);

  // Handle sets, triples, intervals while \infty and symbols are intact
  s = speakIntervalsAndTriples(s);

  // Greek / special math symbols
  s = s.replace(/\\Delta'/g, 'delta prime');
  s = s.replace(/\\Delta/g, 'delta');
  s = s.replace(/\\mathbb\{R\}/g, 'the set of real numbers');
  s = s.replace(/\\setminus/g, 'excluding');
  s = s.replace(/\+\\infty/g, 'plus infinity');
  s = s.replace(/-\\infty/g, 'minus infinity');
  s = s.replace(/\\infty/g, 'infinity');
  s = s.replace(/\\cup/g, 'union');
  s = s.replace(/\\cap/g, 'intersection');
  s = s.replace(/\\in\b/g, 'belongs to');
  s = s.replace(/\\notin\b/g, 'does not belong to');
  s = s.replace(/\\forall\b/g, 'for all');
  s = s.replace(/\\exists\b/g, 'there exists');
  s = s.replace(/\\iff\b/g, 'if and only if');
  s = s.replace(/\\Rightarrow\b/g, 'implies');
  s = s.replace(/\\leftrightarrow\b/g, 'swap with');

  // Row operation arrow E_2 \to E_2 + ... reads "becomes"
  s = s.replace(/(E_?\d)\s*\\to\s*/g, '$1 becomes ');
  s = s.replace(/\\to\b/g, 'goes to');

  s = s.replace(/\\ne\b|\\neq\b/g, 'is not equal to');
  s = s.replace(/\\le\b|\\leq\b/g, 'is less than or equal to');
  s = s.replace(/\\ge\b|\\geq\b/g, 'is greater than or equal to');
  s = s.replace(/\\approx\b/g, 'is approximately');
  s = s.replace(/\\pm\b/g, 'plus or minus');
  s = s.replace(/\\cdot\b|\\times\b/g, 'times');
  s = s.replace(/\\mid\b/g, 'such that');
  s = s.replace(/\\%/g, ' percent');
  s = s.replace(/\\widehat\{([^}]+)\}/g, 'angle $1');
  s = s.replace(/\\triangle/g, 'triangle');

  // Decimal comma inside braces 0{,}03 -> 0.03
  s = s.replace(/(\d)\{,\}(\d)/g, '$1.$2');
  s = s.replace(/\{\}/g, '');

  // Prime notation b'^2 -> b prime squared
  s = s.replace(/([a-zA-Z])'\^2/g, '$1 prime squared');
  s = s.replace(/([a-zA-Z])'/g, '$1 prime');

  // Exponents ^2, ^3, ^{n}
  s = s.replace(/\^\{([^}]+)\}/g, (_m, exp) => {
    const e = exp.trim();
    if (e === '2') return ' squared';
    if (e === '3') return ' cubed';
    return ` to the power ${latexToSpeech(e)}`;
  });
  s = s.replace(/\^2\b/g, ' squared');
  s = s.replace(/\^3\b/g, ' cubed');
  s = s.replace(/\^([a-zA-Z0-9])/g, (_m, e) => ` to the power ${e}`);

  // Subscripts _{...} and _n
  s = s.replace(/_\{([^}]+)\}/g, (_m, sub) => ` sub ${latexToSpeech(sub.trim())}`);
  s = s.replace(/_([0-9a-zA-Z])/g, (_m, sub) => {
    if (/^\d$/.test(sub)) return ` sub ${intToWords(parseInt(sub, 10))}`;
    return ` sub ${sub}`;
  });

  // Functions like f(x), g(x), S(x), T(x)
  s = s.replace(/\b([fgSTPQHh])\s*\(([xyzntab])\)/g, '$1 of $2');

  // Calculator unary (-)
  s = s.replace(/\(-\)/g, 'negative ');

  // Normalize Unicode minus to ASCII hyphen
  s = s.replace(/\u2212/g, '-');

  // Negative sign at start, after '=', '(', ',', ';', 'becomes', 'plus', 'equals'
  s = s.replace(/(^|[=(,;:+\s]|becomes\s+|equals\s+|plus\s+)-\s*(\d+(?:\.\d+)?|[a-zA-Z])/g, (match, prefix, target) => {
    // Only treat as unary negative when prefix is start or delimiter
    if (prefix === ' ') return match;
    return `${prefix} negative ${target}`;
  });

  // Handle leading negative at beginning of string or after space + "="
  s = s.replace(/^\s*-\s*/, 'negative ');

  // Basic comparison & arithmetic operators
  s = s.replace(/=/g, ' equals ');
  s = s.replace(/</g, ' is less than ');
  s = s.replace(/>/g, ' is greater than ');
  s = s.replace(/\+/g, ' plus ');
  s = s.replace(/-/g, ' minus ');

  // Convert decimal numbers even when immediately followed by a variable (e.g. 0.03x)
  s = s.replace(/\d+\.\d+/g, (m) => `${decimalToWords(m)} `);
  // Convert integers even when immediately followed by a variable (e.g. 2z, 4ac, 5y)
  s = s.replace(/\d+/g, (m) => {
    const v = parseInt(m, 10);
    return v <= 100000 ? `${intToWords(v)} ` : m;
  });

  // Add subtle spacing before parenthesized row factor like (negative seven)E -> (negative seven) times E
  s = s.replace(/\)\s*E(?=\s+sub)/g, ') times E');

  // Clean stray braces, escaped braces, or unknown LaTeX commands (never say "backslash...")
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  s = s.replace(/\\[{}\s]/g, ' ');
  s = s.replace(/[{}]/g, ' ');
  s = s.replace(/\\/g, ' ');
  s = s.replace(/\s+/g, ' ');
  s = s.replace(/\s+([,.;:])/g, '$1');
  s = s.replace(/negative\s+negative/g, 'negative');
  s = s.replace(/plus\s+minus/g, 'plus minus');
  s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');

  return s.trim();
}

/**
 * Converts a mixed prose + $...$ + $$...$$ + |table| string into spoken English paragraphs.
 * Supports optional override `speech`.
 */
export function richTextToSpeechChunks(text: string, overrideSpeech?: string): string[] {
  if (overrideSpeech && overrideSpeech.trim()) {
    return [overrideSpeech.trim()];
  }
  const lines = text.split('\n');
  const chunks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // Markdown pipe table -> read row by row "col1: val1; col2: val2"
    if (trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseCells = (rowStr: string) =>
        rowStr
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseCells(tableLines[0]);
      const dataStart = tableLines.length > 1 && /^[\s|:\-]+$/.test(tableLines[1]) ? 2 : 1;
      for (const rStr of tableLines.slice(dataStart)) {
        const vals = parseCells(rStr);
        const rowText = vals
          .map((v, colIdx) => {
            const h = headers[colIdx] ? convertMixedLineToSpeech(headers[colIdx]) : '';
            const val = convertMixedLineToSpeech(v);
            return h ? `${h}: ${val}` : val;
          })
          .join('; ');
        if (rowText.trim()) chunks.push(rowText);
      }
      continue;
    }

    // Standalone multiline $$...$$
    if (trimmed.startsWith('$$') && !trimmed.endsWith('$$')) {
      let acc = trimmed;
      i++;
      while (i < lines.length && !acc.endsWith('$$')) {
        acc += ' ' + lines[i].trim();
        i++;
      }
      chunks.push(convertMixedLineToSpeech(acc));
      continue;
    }

    const spoken = convertMixedLineToSpeech(trimmed);
    if (spoken) chunks.push(spoken);
    i++;
  }

  return chunks;
}

function convertMixedLineToSpeech(line: string): string {
  // Replace $$...$$ first
  let s = line.replace(/\$\$([\s\S]*?)\$\$/g, (_m, tex) => ` ${latexToSpeech(tex)} `);
  // Replace inline $...$ (ignoring escaped \$)
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] === '\\' && s[i + 1] === '$') {
      out += 'dollar ';
      i += 2;
      continue;
    }
    if (s[i] === '$') {
      const end = s.indexOf('$', i + 1);
      if (end !== -1) {
        const tex = s.slice(i + 1, end);
        out += ' ' + latexToSpeech(tex) + ' ';
        i = end + 1;
        continue;
      }
    }
    out += s[i];
    i++;
  }
  out = out.replace(/No-Solution/gi, 'no solution');
  out = out.replace(/Infinite Sol/gi, 'infinite solutions');
  out = out.replace(/✓/g, 'correct').replace(/✗/g, 'incorrect').replace(/•/g, ', ');
  return out.replace(/\s+/g, ' ').trim();
}
