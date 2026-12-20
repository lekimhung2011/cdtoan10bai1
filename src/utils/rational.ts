/**
 * Exact BigInt rational arithmetic for solving 3x4 linear systems
 * without any floating-point rounding error.
 */

export interface Rational {
  n: bigint;
  d: bigint; // always > 0
}

export function bigAbs(a: bigint): bigint {
  return a < 0n ? -a : a;
}

export function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function makeRational(n: bigint, d: bigint = 1n): Rational {
  if (d === 0n) {
    throw new Error('Division by zero');
  }
  if (n === 0n) {
    return { n: 0n, d: 1n };
  }
  let num = n;
  let den = d;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = bigGcd(num, den);
  return { n: num / g, d: den / g };
}

export const R_ZERO: Rational = { n: 0n, d: 1n };
export const R_ONE: Rational = { n: 1n, d: 1n };
export const R_NEG_ONE: Rational = { n: -1n, d: 1n };

export function rFromInt(v: number | bigint): Rational {
  return makeRational(BigInt(v), 1n);
}

export function rAdd(a: Rational, b: Rational): Rational {
  return makeRational(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function rSub(a: Rational, b: Rational): Rational {
  return makeRational(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function rMul(a: Rational, b: Rational): Rational {
  return makeRational(a.n * b.n, a.d * b.d);
}

export function rDiv(a: Rational, b: Rational): Rational {
  if (b.n === 0n) throw new Error('Division by zero');
  return makeRational(a.n * b.d, a.d * b.n);
}

export function rNeg(a: Rational): Rational {
  return { n: -a.n, d: a.d };
}

export function rAbs(a: Rational): Rational {
  return { n: bigAbs(a.n), d: a.d };
}

export function rEq(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function rIsZero(a: Rational): boolean {
  return a.n === 0n;
}

export function rIsOne(a: Rational): boolean {
  return a.n === 1n && a.d === 1n;
}

export function rIsNegOne(a: Rational): boolean {
  return a.n === -1n && a.d === 1n;
}

export function rIsUnit(a: Rational): boolean {
  return rIsOne(a) || rIsNegOne(a);
}

export function rIsNeg(a: Rational): boolean {
  return a.n < 0n;
}

export function rIsInt(a: Rational): boolean {
  return a.d === 1n;
}

export function rToNumber(a: Rational): number {
  return Number(a.n) / Number(a.d);
}

/**
 * Parses integer, decimal (using "." or ","), Unicode minus "−", or fraction "a/b".
 * Returns null if invalid or empty.
 */
export function parseRational(raw: string | number): Rational | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    if (Number.isInteger(raw)) return rFromInt(raw);
    return parseRational(String(raw));
  }

  let s = raw.trim().replace(/\s+/g, '').replace(/[\u2212\u2013\u2014]/g, '-');
  if (!s) return null;

  // Handle fraction a/b (allows decimals in numerator/denominator too)
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return null;
    const num = parseDecimalToRational(parts[0]);
    const den = parseDecimalToRational(parts[1]);
    if (!num || !den || rIsZero(den)) return null;
    return rDiv(num, den);
  }

  return parseDecimalToRational(s);
}

function parseDecimalToRational(s: string): Rational | null {
  if (!s) return null;
  const normalized = s.replace(/,/g, '.');
  const match = normalized.match(/^([+-]?)(\d*)(?:\.(\d*))?$/);
  if (!match) return null;
  const [, sign, intPart, fracPart] = match;
  if (!intPart && !fracPart) return null;
  const digits = (intPart || '0') + (fracPart || '');
  const power = fracPart ? fracPart.length : 0;
  let num = BigInt(digits);
  if (sign === '-') num = -num;
  const den = 10n ** BigInt(power);
  return makeRational(num, den);
}

/**
 * Formats an exact rational as LaTeX.
 * When decimalHint is true and denominator is a clean power of 10 (<= 10000),
 * formats as exact decimal (vi: 0{,}03; en: 0.03); otherwise uses \dfrac{a}{b}.
 */
export function rToTex(a: Rational, lang: 'vi' | 'en', decimalHint = false): string {
  if (a.d === 1n) {
    return a.n.toString();
  }
  const absN = bigAbs(a.n);
  const sign = a.n < 0n ? '-' : '';
  if (decimalHint && isTerminatingPow10(a.d)) {
    const dec = rationalToDecimalString(a, lang === 'vi' ? ',' : '.');
    return lang === 'vi' ? dec.replace(',', '{,}') : dec;
  }
  return `${sign}\\dfrac{${absN.toString()}}{${a.d.toString()}}`;
}

export function rAbsToTex(a: Rational, lang: 'vi' | 'en', decimalHint = false): string {
  return rToTex(rAbs(a), lang, decimalHint);
}

export function rToPlain(a: Rational, lang: 'vi' | 'en' = 'vi'): string {
  if (a.d === 1n) return a.n.toString();
  if (isTerminatingPow10(a.d) && a.d <= 10000n) {
    return rationalToDecimalString(a, lang === 'vi' ? ',' : '.');
  }
  return `${a.n.toString()}/${a.d.toString()}`;
}

export function rToInputString(a: Rational): string {
  if (a.d === 1n) return a.n.toString();
  return `${a.n.toString()}/${a.d.toString()}`;
}

function isTerminatingPow10(d: bigint): boolean {
  let x = d;
  if (x <= 1n || x > 1000000n) return false;
  while (x % 2n === 0n) x /= 2n;
  while (x % 5n === 0n) x /= 5n;
  return x === 1n && d >= 2n;
}

function rationalToDecimalString(a: Rational, sep: string): string {
  const neg = a.n < 0n;
  let num = bigAbs(a.n);
  const den = a.d;
  const intPart = num / den;
  let rem = num % den;
  if (rem === 0n) return (neg ? '-' : '') + intPart.toString();
  let frac = '';
  for (let i = 0; i < 6 && rem !== 0n; i++) {
    rem *= 10n;
    frac += (rem / den).toString();
    rem %= den;
  }
  return `${neg ? '-' : ''}${intPart.toString()}${sep}${frac}`;
}

/**
 * Formats a linear expression constant + coef * varName in LaTeX.
 * E.g. (6, -5, 'y') -> "6 - 5y" or "-5y + 6"
 */
export function linearExprToTex(
  constant: Rational,
  coef: Rational,
  varName: string,
  lang: 'vi' | 'en',
  decimalHint = false
): string {
  if (rIsZero(coef)) {
    return rToTex(constant, lang, decimalHint);
  }
  const absCoefTex = rIsUnit(coef) ? '' : rAbsToTex(coef, lang, decimalHint);
  const term = `${absCoefTex}${varName}`;
  if (rIsZero(constant)) {
    return (rIsNeg(coef) ? '-' : '') + term;
  }
  const constTex = rToTex(constant, lang, decimalHint);
  return rIsNeg(coef) ? `${constTex} - ${term}` : `${constTex} + ${term}`;
}
