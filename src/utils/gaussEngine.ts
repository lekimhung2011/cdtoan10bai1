import type { Lang } from '../types';
import {
  type Rational,
  R_ZERO,
  R_ONE,
  R_NEG_ONE,
  parseRational,
  rAdd,
  rDiv,
  rFromInt,
  rIsInt,
  rIsNeg,
  rIsOne,
  rIsUnit,
  rIsZero,
  rMul,
  rNeg,
  rSub,
  rToPlain,
  rToTex,
  rAbsToTex,
  linearExprToTex,
} from './rational';

export type Matrix3x4 = Rational[][];
export type RawCell = number | string;
export type RawMatrix = RawCell[][];

export type SolutionKind = 'unique' | 'none' | 'infinite';

export interface GaussStep {
  id: number;
  kind: 'swap' | 'eliminate' | 'redundant' | 'contradiction';
  description: { vi: string; en: string };
  operationTex: string;
  matrix: Matrix3x4;
  changedRows: number[];
  useDecimalHint: boolean;
}

export interface BackSubLine {
  tex: string;
  note: { vi: string; en: string };
}

export interface ParametricComponent {
  constant: Rational;
  coef: Rational; // coefficient of free variable
}

export interface SolveResult {
  kind: SolutionKind;
  steps: GaussStep[];
  finalMatrix: Matrix3x4; // active rows after dropping redundant 0=0 rows (up to 3)
  rankCoeff: number;
  rankAug: number;
  solution?: [Rational, Rational, Rational];
  backSubLines: BackSubLine[];
  freeVar?: 'x' | 'y' | 'z';
  parametric?: [ParametricComponent, ParametricComponent, ParametricComponent];
  solutionSetTex?: string;
  contradictionTex?: string;
  freeVarNote?: { vi: string; en: string };
}

export interface EvalCheckRow {
  rowIndex: number;
  lhsExprTex: string;
  lhsValue: Rational;
  rhsValue: Rational;
  passed: boolean;
}

export function cloneMatrix(m: Matrix3x4): Matrix3x4 {
  return m.map((row) => row.map((cell) => ({ n: cell.n, d: cell.d })));
}

export function parseRawMatrix(raw: RawMatrix): { matrix: Matrix3x4 | null; error?: string } {
  const matrix: Matrix3x4 = [];
  for (let i = 0; i < raw.length; i++) {
    const row: Rational[] = [];
    for (let j = 0; j < 4; j++) {
      const val = raw[i]?.[j];
      const parsed = val === undefined ? null : parseRational(val);
      if (!parsed) {
        return {
          matrix: null,
          error: `(${i + 1}, ${j + 1})`,
        };
      }
      row.push(parsed);
    }
    matrix.push(row);
  }
  return { matrix };
}

export function matrixHasDecimalInput(raw: RawMatrix): boolean {
  return raw.some((row) =>
    row.some((cell) => {
      const s = String(cell);
      return s.includes('.') || s.includes(',');
    })
  );
}

export function matrixHasTerminatingDecimals(m: Matrix3x4): boolean {
  for (const row of m) {
    for (const c of row) {
      if (c.d > 1n) {
        let d = c.d;
        while (d % 2n === 0n) d /= 2n;
        while (d % 5n === 0n) d /= 5n;
        if (d === 1n && c.d <= 10000n) return true;
      }
    }
  }
  return false;
}

/**
 * Ported directly from sysTex in src/data/lessonData.ts, upgraded to exact Rationals
 * so every intermediate Gaussian step keeps exact fractions or decimals aligned in columns.
 */
export function rationalSysTex(
  rows: Matrix3x4,
  lang: Lang,
  vars: string[] = ['x', 'y', 'z'],
  decimalHint = false
): string {
  const safeRows = rows.length > 0 ? rows : [[R_ZERO, R_ZERO, R_ZERO, R_ZERO]];
  const body = safeRows.map((row) => {
    const cells: string[] = [];
    let first = true;
    for (let j = 0; j < 3; j++) {
      const v = row[j];
      let cell = '';
      if (!rIsZero(v)) {
        const a = rIsUnit(v) ? '' : rAbsToTex(v, lang, decimalHint);
        const term = a + vars[j];
        const neg = rIsNeg(v);
        cell = first ? (neg ? '-' : '') + term : '{}' + (neg ? '-' : '+') + term;
        first = false;
      }
      cells.push((j > 0 ? '\\mkern-6mu ' : '') + cell);
    }
    if (first) cells[0] = '0';
    const d = row[3];
    cells.push('\\mkern-6mu =');
    cells.push((rIsNeg(d) ? '-' : '') + rAbsToTex(d, lang, decimalHint));
    return cells.join(' & ');
  });
  return '\\left\\{\\begin{array}{rrrcr} ' + body.join(' \\\\ ') + ' \\end{array}\\right.';
}

/**
 * Helper to format a multiplier k cleanly inside row operations like (-7)E_1 or \dfrac{1}{2}E_1
 */
function factorTex(k: Rational, lang: Lang, decimalHint: boolean): string {
  const t = rToTex(k, lang, decimalHint);
  if (rIsNeg(k) || !rIsInt(k)) {
    return `(${t})`;
  }
  return t;
}

function factorPlain(k: Rational, lang: Lang, decimalHint: boolean): string {
  const t = decimalHint ? rToPlain(k, lang) : k.d === 1n ? k.n.toString() : `${k.n}/${k.d}`;
  if (rIsNeg(k)) return `(${t})`;
  return t;
}

function eqOrdinalVi(idx: number): string {
  return idx === 0 ? 'thứ nhất' : idx === 1 ? 'thứ hai' : 'thứ ba';
}

function eqOrdinalEn(idx: number): string {
  return idx === 0 ? 'first' : idx === 1 ? 'second' : 'third';
}

function isRowCoeffZero(row: Rational[]): boolean {
  return rIsZero(row[0]) && rIsZero(row[1]) && rIsZero(row[2]);
}

function computeRanks(original: Matrix3x4): { rankCoeff: number; rankAug: number } {
  const m = cloneMatrix(original);
  const rows = m.length;
  let pivotRow = 0;
  let rankCoeff = 0;

  for (let col = 0; col < 3 && pivotRow < rows; col++) {
    let found = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (!rIsZero(m[r][col])) {
        found = r;
        break;
      }
    }
    if (found === -1) continue;
    [m[pivotRow], m[found]] = [m[found], m[pivotRow]];
    const piv = m[pivotRow][col];
    for (let r = pivotRow + 1; r < rows; r++) {
      if (!rIsZero(m[r][col])) {
        const f = rDiv(m[r][col], piv);
        for (let c = col; c < 4; c++) {
          m[r][c] = rSub(m[r][c], rMul(f, m[pivotRow][c]));
        }
      }
    }
    pivotRow++;
    rankCoeff++;
  }

  let rankAug = rankCoeff;
  for (let r = pivotRow; r < rows; r++) {
    if (!rIsZero(m[r][3])) {
      rankAug++;
      break;
    }
  }
  return { rankCoeff, rankAug };
}

/**
 * Solves a 3x4 linear system using exact textbook Gaussian elimination.
 */
export function solveSystem(inputMatrix: Matrix3x4, useDecimalHint = false): SolveResult {
  const decimalHint = useDecimalHint;
  const m = cloneMatrix(inputMatrix);
  const steps: GaussStep[] = [];
  let stepId = 1;
  const { rankCoeff, rankAug } = computeRanks(inputMatrix);

  const pushStep = (
    kind: GaussStep['kind'],
    description: { vi: string; en: string },
    operationTex: string,
    snapshot: Matrix3x4,
    changedRows: number[]
  ) => {
    steps.push({
      id: stepId++,
      kind,
      description,
      operationTex,
      matrix: cloneMatrix(snapshot),
      changedRows,
      useDecimalHint: decimalHint,
    });
  };

  let pivotRow = 0;

  for (let col = 0; col < 3 && pivotRow < m.length; col++) {
    // Textbook pivot preference:
    // If current row has 0 in col, OR does not have ±1 while a lower row has ±1, swap.
    let swapTarget = -1;
    const current = m[pivotRow][col];
    if (rIsZero(current)) {
      for (let r = pivotRow + 1; r < m.length; r++) {
        if (rIsUnit(m[r][col])) {
          swapTarget = r;
          break;
        }
      }
      if (swapTarget === -1) {
        for (let r = pivotRow + 1; r < m.length; r++) {
          if (!rIsZero(m[r][col])) {
            swapTarget = r;
            break;
          }
        }
      }
    } else if (!rIsUnit(current)) {
      for (let r = pivotRow + 1; r < m.length; r++) {
        if (rIsUnit(m[r][col])) {
          swapTarget = r;
          break;
        }
      }
    }

    if (swapTarget !== -1) {
      [m[pivotRow], m[swapTarget]] = [m[swapTarget], m[pivotRow]];
      pushStep(
        'swap',
        {
          vi: `Đổi chỗ phương trình ${eqOrdinalVi(pivotRow)} và phương trình ${eqOrdinalVi(swapTarget)}.`,
          en: `Swap the ${eqOrdinalEn(pivotRow)} and ${eqOrdinalEn(swapTarget)} equations.`,
        },
        `E_${pivotRow + 1} \\leftrightarrow E_${swapTarget + 1}`,
        m,
        [pivotRow, swapTarget]
      );
    }

    if (rIsZero(m[pivotRow][col])) {
      continue; // No pivot in this column
    }

    const pivotVal = m[pivotRow][col];
    const varName = ['x', 'y', 'z'][col];

    // Eliminate column below pivotRow
    for (let r = pivotRow + 1; r < m.length; r++) {
      if (rIsZero(m[r][col])) continue;
      const k = rNeg(rDiv(m[r][col], pivotVal));
      for (let c = col; c < 4; c++) {
        m[r][c] = rAdd(m[r][c], rMul(k, m[pivotRow][c]));
      }
      // Clean tiny exact zero check already guaranteed by BigInt
      const kPlainVi = factorPlain(k, 'vi', decimalHint);
      const kPlainEn = factorPlain(k, 'en', decimalHint);
      const opTex = `E_${r + 1} \\to E_${r + 1} + ${factorTex(k, 'vi', decimalHint)}E_${pivotRow + 1}`;
      pushStep(
        'eliminate',
        {
          vi: `Nhân phương trình ${eqOrdinalVi(pivotRow)} với ${kPlainVi} rồi cộng với phương trình ${eqOrdinalVi(r)} (khử $${varName}$).`,
          en: `Multiply the ${eqOrdinalEn(pivotRow)} equation by ${kPlainEn} and add to the ${eqOrdinalEn(r)} equation (eliminate $${varName}$).`,
        },
        opTex,
        m,
        [r]
      );

      // Immediately stop on contradiction 0 = k (k != 0)
      if (isRowCoeffZero(m[r]) && !rIsZero(m[r][3])) {
        const rhsVi = rToTex(m[r][3], 'vi', decimalHint);
        const contradictionTex = `0 = ${rhsVi}`;
        pushStep(
          'contradiction',
          {
            vi: `Phương trình ${eqOrdinalVi(r)} trở thành đẳng thức vô lí $${contradictionTex}$. Vậy hệ phương trình vô nghiệm.`,
            en: `The ${eqOrdinalEn(r)} equation becomes the contradiction $0 = ${rToTex(m[r][3], 'en', decimalHint)}$. Hence the system has no solution.`,
          },
          contradictionTex,
          m,
          [r]
        );
        return {
          kind: 'none',
          steps,
          finalMatrix: m,
          rankCoeff,
          rankAug,
          backSubLines: [],
          contradictionTex,
        };
      }
    }

    pivotRow++;
  }

  // Check for contradictions or redundant 0 = 0 rows in remaining equations
  const activeRows: Matrix3x4 = [];
  for (let r = 0; r < m.length; r++) {
    if (isRowCoeffZero(m[r])) {
      if (!rIsZero(m[r][3])) {
        const rhsVi = rToTex(m[r][3], 'vi', decimalHint);
        const contradictionTex = `0 = ${rhsVi}`;
        pushStep(
          'contradiction',
          {
            vi: `Xuất hiện đẳng thức vô lí $${contradictionTex}$. Vậy hệ phương trình vô nghiệm.`,
            en: `The contradiction $0 = ${rToTex(m[r][3], 'en', decimalHint)}$ appears. Hence the system has no solution.`,
          },
          contradictionTex,
          m,
          [r]
        );
        return {
          kind: 'none',
          steps,
          finalMatrix: m,
          rankCoeff,
          rankAug,
          backSubLines: [],
          contradictionTex,
        };
      }
      // Redundant equation 0 = 0
      const remaining = m.filter((_, idx) => idx !== r && !(idx < r && isRowCoeffZero(m[idx]) && rIsZero(m[idx][3])));
      pushStep(
        'redundant',
        {
          vi: `Phương trình ${eqOrdinalVi(r)} trở thành $0 = 0$ (phương trình thừa, bỏ đi).`,
          en: `The ${eqOrdinalEn(r)} equation becomes $0 = 0$ (redundant equation, drop it).`,
        },
        `0 = 0`,
        remaining.length > 0 ? remaining : [m[0]],
        []
      );
      continue;
    }
    activeRows.push(m[r]);
  }

  // Determine pivot columns of activeRows
  const pivotCols: number[] = [];
  for (const row of activeRows) {
    const col = row.findIndex((c, idx) => idx < 3 && !rIsZero(c));
    if (col !== -1) pivotCols.push(col);
  }

  // Case: Unique solution (rank 3)
  if (pivotCols.length === 3) {
    const sol: [Rational, Rational, Rational] = [R_ZERO, R_ZERO, R_ZERO];
    const backSubLines: BackSubLine[] = [];
    const vars = ['x', 'y', 'z'];

    for (let i = 2; i >= 0; i--) {
      const row = activeRows[i];
      let rhs = row[3];
      for (let j = i + 1; j < 3; j++) {
        if (!rIsZero(row[j])) {
          rhs = rSub(rhs, rMul(row[j], sol[j]));
        }
      }
      sol[i] = rDiv(rhs, row[i]);

      const eqLeft = rowToSingleEqTex(row, 'vi', vars, decimalHint);
      const valVi = rToTex(sol[i], 'vi', decimalHint);
      const valEn = rToTex(sol[i], 'en', decimalHint);
      backSubLines.push({
        tex: `${vars[i]} = ${valVi}`,
        note: {
          vi: `Từ $${eqLeft}$, suy ra $${vars[i]} = ${valVi}$.`,
          en: `From $${rowToSingleEqTex(row, 'en', vars, decimalHint)}$, we get $${vars[i]} = ${valEn}$.`,
        },
      });
    }

    return {
      kind: 'unique',
      steps,
      finalMatrix: activeRows,
      rankCoeff,
      rankAug,
      solution: sol,
      backSubLines,
    };
  }

  // Case: Infinitely many solutions (rank < 3, consistent)
  // Pick the last non-pivot column as the free variable (usually z, sometimes y)
  const freeCol = [2, 1, 0].find((c) => !pivotCols.includes(c)) ?? 2;
  const freeVar = (['x', 'y', 'z'] as const)[freeCol];

  // Express each variable as constant + coef * t (using freeVar as parameter t or itself)
  const param: [ParametricComponent, ParametricComponent, ParametricComponent] = [
    { constant: R_ZERO, coef: R_ZERO },
    { constant: R_ZERO, coef: R_ZERO },
    { constant: R_ZERO, coef: R_ZERO },
  ];
  param[freeCol] = { constant: R_ZERO, coef: R_ONE };

  // Also eliminate any other non-pivot columns cleanly if rank = 1 (set extra free vars = 0 for display note)
  const extraFreeCols = [0, 1, 2].filter((c) => !pivotCols.includes(c) && c !== freeCol);

  const backSubLines: BackSubLine[] = [];
  const vars = ['x', 'y', 'z'];

  if (extraFreeCols.length > 0) {
    // Handle rank 1 (rare edge case, e.g. all equations proportional): express first pivot var in terms of both
    const row = activeRows[0];
    const pCol = pivotCols[0];
    const pVar = vars[pCol];
    const partsVi: string[] = [];
    const partsEn: string[] = [];
    let hasTerm = false;
    if (!rIsZero(row[3])) {
      const cVal = rDiv(row[3], row[pCol]);
      partsVi.push(rToTex(cVal, 'vi', decimalHint));
      partsEn.push(rToTex(cVal, 'en', decimalHint));
      hasTerm = true;
    }
    for (let j = 0; j < 3; j++) {
      if (j === pCol || rIsZero(row[j])) continue;
      const coef = rNeg(rDiv(row[j], row[pCol]));
      const absTex = rIsUnit(coef) ? '' : rAbsToTex(coef, 'vi', decimalHint);
      const absTexEn = rIsUnit(coef) ? '' : rAbsToTex(coef, 'en', decimalHint);
      const sign = rIsNeg(coef) ? (hasTerm ? ' - ' : '-') : hasTerm ? ' + ' : '';
      partsVi.push(`${sign}${absTex}${vars[j]}`);
      partsEn.push(`${sign}${absTexEn}${vars[j]}`);
      hasTerm = true;
    }
    if (!hasTerm) {
      partsVi.push('0');
      partsEn.push('0');
    }
    const exprVi = partsVi.join('');
    const exprEn = partsEn.join('');
    const tupleVi = vars.map((v, idx) => (idx === pCol ? exprVi : v)).join('; ');
    const cond = extraFreeCols.concat(freeCol).map((c) => vars[c]).join(', ');
    const solutionSetTex = `S = \\{(${tupleVi}) \\mid ${cond} \\in \\mathbb{R}\\}`;

    // Populate parametric line for t = 0, t = 1 check (holding extra free vars at 0)
    const pConst = rDiv(row[3], row[pCol]);
    const pCoef = rNeg(rDiv(row[freeCol], row[pCol]));
    param[pCol] = { constant: pConst, coef: pCoef };

    return {
      kind: 'infinite',
      steps,
      finalMatrix: activeRows,
      rankCoeff,
      rankAug,
      freeVar,
      parametric: param,
      solutionSetTex,
      backSubLines: [
        {
          tex: `${pVar} = ${exprVi}`,
          note: {
            vi: `Hệ còn 1 phương trình độc lập, rút $${pVar} = ${exprVi}$ theo hai ẩn tự do $${cond}$.`,
            en: `Only 1 independent equation remains; solve for $${pVar} = ${exprEn}$ in terms of $${cond}$.`,
          },
        },
      ],
      freeVarNote: {
        vi: `Chọn $${freeVar}$ làm ẩn tự do (các ẩn còn lại tuỳ ý). Có thể chọn ẩn tự do khác để được dạng tập nghiệm tương đương.`,
        en: `Using $${freeVar}$ as a free variable (with remaining free variable arbitrary). Choosing a different free variable gives an equivalent solution set.`,
      },
    };
  }

  // Standard rank 2 case (trapezoidal system, 1 free variable)
  backSubLines.push({
    tex: `${freeVar} = t \\in \\mathbb{R}`,
    note: {
      vi: `Chọn $${freeVar} = t$ là ẩn tự do ($t \\in \\mathbb{R}$).`,
      en: `Let $${freeVar} = t$ be the free variable ($t \\in \\mathbb{R}$).`,
    },
  });

  for (let i = activeRows.length - 1; i >= 0; i--) {
    const row = activeRows[i];
    const pCol = pivotCols[i];
    const piv = row[pCol];

    let rhsConst = row[3];
    let rhsCoef = R_ZERO;

    for (let j = 0; j < 3; j++) {
      if (j === pCol || rIsZero(row[j])) continue;
      rhsConst = rSub(rhsConst, rMul(row[j], param[j].constant));
      rhsCoef = rSub(rhsCoef, rMul(row[j], param[j].coef));
    }

    const finalConst = rDiv(rhsConst, piv);
    const finalCoef = rDiv(rhsCoef, piv);
    param[pCol] = { constant: finalConst, coef: finalCoef };

    const exprVi = linearExprToTex(finalConst, finalCoef, 't', 'vi', decimalHint);
    const exprEn = linearExprToTex(finalConst, finalCoef, 't', 'en', decimalHint);
    backSubLines.push({
      tex: `${vars[pCol]} = ${exprVi}`,
      note: {
        vi: `Từ phương trình ${eqOrdinalVi(i)}: $${vars[pCol]} = ${exprVi}$.`,
        en: `From the ${eqOrdinalEn(i)} equation: $${vars[pCol]} = ${exprEn}$.`,
      },
    });
  }

  const tupleVi = param
    .map((comp) => linearExprToTex(comp.constant, comp.coef, 't', 'vi', decimalHint))
    .join('; ');
  const solutionSetTex = `S = \\{(${tupleVi}) \\mid t \\in \\mathbb{R}\\}`;

  return {
    kind: 'infinite',
    steps,
    finalMatrix: activeRows,
    rankCoeff,
    rankAug,
    freeVar,
    parametric: param,
    solutionSetTex,
    backSubLines,
    freeVarNote: {
      vi: `App chọn $${freeVar} = t$ làm ẩn tự do. Nếu sách chọn ẩn tự do khác (ví dụ $y$ ở Ví dụ 5), hai cách biểu diễn tập nghiệm là hoàn toàn tương đương.`,
      en: `This solver picks $${freeVar} = t$ as the free variable. If the textbook chooses a different free variable (for example $y$ in Example 5), both forms represent the exact same solution set.`,
    },
  };
}

function rowToSingleEqTex(
  row: Rational[],
  lang: Lang,
  vars: string[],
  decimalHint: boolean
): string {
  let parts: string[] = [];
  for (let j = 0; j < 3; j++) {
    const v = row[j];
    if (rIsZero(v)) continue;
    const absT = rIsUnit(v) ? '' : rAbsToTex(v, lang, decimalHint);
    const term = `${absT}${vars[j]}`;
    if (parts.length === 0) {
      parts.push((rIsNeg(v) ? '-' : '') + term);
    } else {
      parts.push((rIsNeg(v) ? ' - ' : ' + ') + term);
    }
  }
  const lhs = parts.length > 0 ? parts.join('') : '0';
  return `${lhs} = ${rToTex(row[3], lang, decimalHint)}`;
}

/**
 * Evaluates a candidate triple (x0; y0; z0) against every equation in matrix using exact Rationals.
 */
export function evaluateTriple(
  matrix: Matrix3x4,
  triple: [Rational, Rational, Rational],
  lang: Lang,
  decimalHint = false
): { rows: EvalCheckRow[]; allPassed: boolean } {
  const rows: EvalCheckRow[] = matrix.map((row, idx) => {
    let lhsValue = R_ZERO;
    const terms: string[] = [];
    for (let j = 0; j < 3; j++) {
      const a = row[j];
      const v = triple[j];
      lhsValue = rAdd(lhsValue, rMul(a, v));
      if (rIsZero(a)) continue;
      const vTex = rIsNeg(v) ? `(${rToTex(v, lang, decimalHint)})` : rToTex(v, lang, decimalHint);
      const absA = rIsUnit(a) ? '' : `${rAbsToTex(a, lang, decimalHint)} \\cdot `;
      const term = `${absA}${vTex}`;
      if (terms.length === 0) {
        terms.push((rIsNeg(a) ? '-' : '') + term);
      } else {
        terms.push((rIsNeg(a) ? ' - ' : ' + ') + term);
      }
    }
    const lhsExprTex = terms.length > 0 ? terms.join('') : '0';
    const rhsValue = row[3];
    const passed = lhsValue.n === rhsValue.n && lhsValue.d === rhsValue.d;
    return {
      rowIndex: idx,
      lhsExprTex,
      lhsValue,
      rhsValue,
      passed,
    };
  });
  return { rows, allPassed: rows.every((r) => r.passed) };
}

/**
 * Evaluates a parametric solution at a given integer parameter t.
 */
export function evalParametricAt(
  param: [ParametricComponent, ParametricComponent, ParametricComponent],
  t: number
): [Rational, Rational, Rational] {
  const tR = rFromInt(t);
  return [
    rAdd(param[0].constant, rMul(param[0].coef, tR)),
    rAdd(param[1].constant, rMul(param[1].coef, tR)),
    rAdd(param[2].constant, rMul(param[2].coef, tR)),
  ];
}

/**
 * Generates calculator key tokens for Casio fx-580VN X MODE 5 2
 */
export function buildCalculatorKeySequence(raw: RawMatrix): string[] {
  const keys = ['MODE', '5', '2'];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const s = String(raw[i][j]).trim().replace(/\u2212/g, '-').replace(',', '.');
      if (s.startsWith('-')) {
        keys.push('(-)');
        const rest = s.slice(1);
        for (const ch of rest) {
          keys.push(ch);
        }
      } else {
        for (const ch of s) {
          keys.push(ch);
        }
      }
      keys.push('=');
    }
  }
  keys.push('=');
  return keys;
}

/**
 * Attempts to extract a 3x4 raw matrix from a textbook item's LaTeX problem string
 * (specifically from the first \left\{\begin{array}{rrrcr}...\end{array}\right. block).
 */
export function extractFirstMatrixFromLatex(latex: string): RawMatrix | null {
  const match = latex.match(/\\begin\{array\}\{rrrcr\}([\s\S]*?)\\end\{array\}/);
  if (!match) return null;
  const rowsRaw = match[1].split('\\\\').map((s) => s.trim()).filter(Boolean);
  if (rowsRaw.length !== 3) return null;

  const matrix: RawMatrix = [];
  for (const rStr of rowsRaw) {
    const cells = rStr.split('&').map((c) => c.replace(/\\mkern-6mu/g, '').replace(/\{\}/g, '').trim());
    if (cells.length < 5) return null;
    const row: RawCell[] = [0, 0, 0, 0];
    for (let j = 0; j < 3; j++) {
      const cleaned = cells[j].replace(/\{,\}/g, '.');
      if (!cleaned || cleaned === '0') {
        row[j] = 0;
        continue;
      }
      const varChar = ['x', 'y', 'z'][j];
      const coefStr = cleaned.replace(varChar, '').replace(/^\+/, '');
      if (coefStr === '' || coefStr === '+') row[j] = 1;
      else if (coefStr === '-') row[j] = -1;
      else row[j] = coefStr;
    }
    const rhs = cells[4].replace(/\{,\}/g, '.').trim();
    row[3] = rhs || 0;
    matrix.push(row);
  }
  const parsed = parseRawMatrix(matrix);
  return parsed.matrix ? matrix : null;
}

/**
 * Random system generator for Solver Lab games (no eval, exact integer math)
 */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateSystemByKind(
  targetKind: SolutionKind,
  difficulty: 'easy' | 'hard' = 'easy'
): { matrix: RawMatrix; expectedSolution?: [number, number, number] } {
  const range = difficulty === 'easy' ? 3 : 5;
  const coefRange = difficulty === 'easy' ? 4 : 7;

  if (targetKind === 'unique') {
    const x0 = randInt(-range, range);
    const y0 = randInt(-range, range);
    const z0 = randInt(-range, range);
    for (let attempt = 0; attempt < 50; attempt++) {
      const a: number[][] = [];
      for (let i = 0; i < 3; i++) {
        a.push([randInt(-coefRange, coefRange), randInt(-coefRange, coefRange), randInt(-coefRange, coefRange)]);
      }
      if (difficulty === 'easy') {
        // Put a clean 0 and ±1 to keep student work friendly
        a[0][0] = Math.random() < 0.5 ? 1 : -1;
        a[1][2] = 0;
      }
      const det =
        a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
        a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
        a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
      if (det === 0) continue;
      // Ensure no row is all zeros
      const matrix: RawMatrix = a.map((row) => [
        row[0],
        row[1],
        row[2],
        row[0] * x0 + row[1] * y0 + row[2] * z0,
      ]);
      return { matrix, expectedSolution: [x0, y0, z0] };
    }
    return {
      matrix: [
        [1, 1, 1, x0 + y0 + z0],
        [1, -1, 0, x0 - y0],
        [0, 1, 2, y0 + 2 * z0],
      ],
      expectedSolution: [x0, y0, z0],
    };
  }

  // Generate two independent rows for infinite / none
  let r1 = [1, randInt(-3, 3), randInt(-3, 3), randInt(-5, 5)];
  let r2 = [randInt(-3, 3), randInt(1, 3), randInt(-3, 3), randInt(-5, 5)];
  if (r1[0] * r2[1] === r1[1] * r2[0]) {
    r2[1] = r2[1] + 1;
  }
  const offset = targetKind === 'none' ? (Math.random() < 0.5 ? randInt(1, 4) : randInt(-4, -1)) : 0;
  const r3 = [r1[0] + r2[0], r1[1] + r2[1], r1[2] + r2[2], r1[3] + r2[3] + offset];
  return { matrix: [r1, r2, r3] };
}

/**
 * Formats a solution triple nicely for compact badges/UI text
 */
export function formatTriplePlain(sol: [Rational, Rational, Rational], lang: Lang): string {
  return `(${sol.map((v) => rToPlain(v, lang)).join('; ')})`;
}

export function formatTripleTex(sol: [Rational, Rational, Rational], lang: Lang, decimalHint = false): string {
  return `(${sol.map((v) => rToTex(v, lang, decimalHint)).join('; ')})`;
}

/**
 * Textbook presets shared across canvases
 */
export const CHECK_PRESETS: { id: string; label: { vi: string; en: string }; matrix: RawMatrix; triple: RawCell[] }[] = [
  {
    id: 'hd1b',
    label: { vi: 'HĐ1b (1; 3; −2)', en: 'Activity 1b (1; 3; −2)' },
    matrix: [[1, 1, 1, 2], [1, 2, 3, 1], [2, 1, 3, -1]],
    triple: [1, 3, -2],
  },
  {
    id: 'hd1c',
    label: { vi: 'HĐ1c (1; 1; 2)', en: 'Activity 1c (1; 1; 2)' },
    matrix: [[1, 1, 1, 2], [1, 2, 3, 1], [2, 1, 3, -1]],
    triple: [1, 1, 2],
  },
  {
    id: 'vd1b',
    label: { vi: 'Ví dụ 1b (1; 2; −3)', en: 'Example 1b (1; 2; −3)' },
    matrix: [[-2, 1, 1, -3], [5, 1, -3, 16], [1, 2, 0, 5]],
    triple: [1, 2, -3],
  },
  {
    id: 'lt1b',
    label: { vi: 'Luyện tập 1b (−3; 2; −1)', en: 'Practice 1b (−3; 2; −1)' },
    matrix: [[-1, 1, 1, 4], [2, 1, -3, -1], [3, 0, -2, -7]],
    triple: [-3, 2, -1],
  },
];

export const GAUSS_PRESETS: { id: string; label: { vi: string; en: string }; matrix: RawMatrix }[] = [
  { id: 'hd3', label: { vi: 'HĐ3', en: 'Act. 3' }, matrix: [[1, 1, -2, 3], [-1, 1, 6, 13], [2, 1, -9, -5]] },
  { id: 'vd3', label: { vi: 'Ví dụ 3', en: 'Ex. 3' }, matrix: [[1, 1, 1, 2], [7, 3, 1, 4], [-5, 7, -2, 5]] },
  { id: 'vd4', label: { vi: 'Ví dụ 4', en: 'Ex. 4' }, matrix: [[2, 1, -1, 5], [1, 1, 1, 3], [5, 4, 2, 10]] },
  { id: 'vd5', label: { vi: 'Ví dụ 5', en: 'Ex. 5' }, matrix: [[5, 1, -4, 2], [1, -1, -1, -1], [3, 3, -2, 4]] },
  { id: 'vd6', label: { vi: 'Ví dụ 6', en: 'Ex. 6' }, matrix: [[1, 1, 1, 240], [0, -1, 1, 80], ['0,03', '0,04', '0,07', '13,4']] },
  { id: 'lt3a', label: { vi: 'Luyện tập 3a', en: 'Prac. 3a' }, matrix: [[2, 1, -3, 3], [1, 1, 3, 2], [3, -2, 1, -1]] },
  { id: 'lt3b', label: { vi: 'Luyện tập 3b', en: 'Prac. 3b' }, matrix: [[4, 1, 3, -3], [2, 1, -1, 1], [5, 2, 0, 1]] },
  { id: 'lt3c', label: { vi: 'Luyện tập 3c', en: 'Prac. 3c' }, matrix: [[1, 0, 2, -2], [2, 1, -1, 1], [4, 1, 3, -3]] },
];

export const CALC_PRESETS: { id: string; label: { vi: string; en: string }; matrix: RawMatrix }[] = [
  { id: 'hd4', label: { vi: 'HĐ4', en: 'Act. 4' }, matrix: [[-2, -3, 1, 5], [2, 1, 2, -3], [-1, 2, -3, 2]] },
  { id: 'vd7a', label: { vi: 'Ví dụ 7a (No-Sol)', en: 'Ex. 7a (No-Sol)' }, matrix: [[1, 1, 1, 7], [3, -2, 2, 5], [4, -1, 3, 10]] },
  { id: 'vd7b', label: { vi: 'Ví dụ 7b (Infinite)', en: 'Ex. 7b (Infinite)' }, matrix: [[1, 1, 2, 9], [2, -1, 3, 9], [5, 2, 9, 36]] },
  { id: 'vd3', label: { vi: 'Ví dụ 3', en: 'Ex. 3' }, matrix: [[1, 1, 1, 2], [7, 3, 1, 4], [-5, 7, -2, 5]] },
  { id: 'vd4', label: { vi: 'Ví dụ 4', en: 'Ex. 4' }, matrix: [[2, 1, -1, 5], [1, 1, 1, 3], [5, 4, 2, 10]] },
  { id: 'vd5', label: { vi: 'Ví dụ 5', en: 'Ex. 5' }, matrix: [[5, 1, -4, 2], [1, -1, -1, -1], [3, 3, -2, 4]] },
  { id: 'lt3a', label: { vi: 'Luyện tập 3a', en: 'Prac. 3a' }, matrix: [[2, 1, -3, 3], [1, 1, 3, 2], [3, -2, 1, -1]] },
];

export const MODEL_MATRICES: Record<string, RawMatrix> = {
  vd6: [[1, 1, 1, 240], [0, -1, 1, 80], ['0,03', '0,04', '0,07', '13,4']],
  vdung1: [[1, 1, 1, 820], [1, -2, 0, 10], [0, -1, 1, 210]],
  vdung2: [[1, 1, 1, 55], [0, 1, -1, '0,7'], [-1, 0, 1, '1,5']],
};
