import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, FastForward, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import type { Lang } from '../../types';
import {
  evalParametricAt,
  evaluateTriple,
  formatTripleTex,
  GAUSS_PRESETS,
  matrixHasDecimalInput,
  parseRawMatrix,
  rationalSysTex,
  solveSystem,
  type RawMatrix,
} from '../../utils/gaussEngine';
import { rToTex } from '../../utils/rational';
import { MathFormula, RichText } from '../MathText';

interface GaussCanvasProps {
  lang: Lang;
  externalMatrix?: RawMatrix | null;
  externalVersion?: number;
}

export const GaussCanvas: React.FC<GaussCanvasProps> = ({
  lang,
  externalMatrix,
  externalVersion,
}) => {
  const [rawMatrix, setRawMatrix] = useState<RawMatrix>(() =>
    GAUSS_PRESETS[1].matrix.map((r) => r.map((c) => String(c))) // Default: Example 3
  );
  const [visibleSteps, setVisibleSteps] = useState<number>(0);
  const [showVerification, setShowVerification] = useState(false);

  useEffect(() => {
    if (externalMatrix) {
      setRawMatrix(externalMatrix.map((r) => r.map((c) => String(c))));
      setVisibleSteps(999);
      setShowVerification(false);
    }
  }, [externalMatrix, externalVersion]);

  const decHint = useMemo(() => matrixHasDecimalInput(rawMatrix), [rawMatrix]);
  const parsed = useMemo(() => parseRawMatrix(rawMatrix), [rawMatrix]);
  const result = useMemo(() => {
    if (!parsed.matrix) return null;
    return solveSystem(parsed.matrix, decHint);
  }, [parsed.matrix, decHint]);

  const totalSteps = result ? result.steps.length : 0;
  const clampedSteps = Math.min(visibleSteps, totalSteps);
  const finished = result !== null && clampedSteps >= totalSteps;

  const updateCell = (r: number, c: number, val: string) => {
    setRawMatrix((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row))
    );
    setVisibleSteps(0);
    setShowVerification(false);
  };

  const loadPreset = (m: RawMatrix) => {
    setRawMatrix(m.map((r) => r.map((c) => String(c))));
    setVisibleSteps(0);
    setShowVerification(false);
  };

  const handleReset = () => {
    setVisibleSteps(0);
    setShowVerification(false);
  };

  const verificationData = useMemo(() => {
    if (!showVerification || !parsed.matrix || !result) return null;
    if (result.kind === 'unique' && result.solution) {
      return [
        {
          label: formatTripleTex(result.solution, lang, decHint),
          check: evaluateTriple(parsed.matrix, result.solution, lang, decHint),
        },
      ];
    }
    if (result.kind === 'infinite' && result.parametric) {
      const t0 = evalParametricAt(result.parametric, 0);
      const t1 = evalParametricAt(result.parametric, 1);
      return [
        {
          label: `t = 0 \\Rightarrow ${formatTripleTex(t0, lang, decHint)}`,
          check: evaluateTriple(parsed.matrix, t0, lang, decHint),
        },
        {
          label: `t = 1 \\Rightarrow ${formatTripleTex(t1, lang, decHint)}`,
          check: evaluateTriple(parsed.matrix, t1, lang, decHint),
        },
      ];
    }
    return null;
  }, [showVerification, parsed.matrix, result, lang, decHint]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <div>
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          {lang === 'vi'
            ? 'Máy giải hệ từng bước bằng phương pháp Gauss'
            : 'Step-by-step Gaussian elimination solver'}
        </h4>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
          {lang === 'vi'
            ? 'Tính hoàn toàn bằng phân số chính xác. Chọn một ví dụ trong sách hoặc tự nhập hệ, sau đó bấm “Bước kế tiếp”.'
            : 'Computes with exact fractions. Pick a textbook example or enter your own system, then press “Next step”.'}
        </p>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {GAUSS_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPreset(p.matrix)}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500"
          >
            {p.label[lang]}
          </button>
        ))}
      </div>

      {/* Input Grid + Initial System */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            {lang === 'vi' ? 'Ma trận hệ số 3×4' : '3×4 augmented matrix'}
          </div>
          {[0, 1, 2].map((r) => (
            <div key={r} className="grid grid-cols-[1fr_1fr_1fr_auto_1fr] items-center gap-1.5">
              {[0, 1, 2].map((c) => (
                <input
                  key={c}
                  type="text"
                  aria-label={`E${r + 1} ${['x', 'y', 'z'][c]}`}
                  value={String(rawMatrix[r][c])}
                  onChange={(e) => updateCell(r, c, e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              ))}
              <span className="text-center text-sm font-bold text-slate-400">=</span>
              <input
                type="text"
                aria-label={`E${r + 1} d`}
                value={String(rawMatrix[r][3])}
                onChange={(e) => updateCell(r, 3, e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'Hệ ban đầu' : 'Initial system'}
          </div>
          {parsed.matrix ? (
            <MathFormula tex={rationalSysTex(parsed.matrix, lang, ['x', 'y', 'z'], decHint)} display={true} />
          ) : (
            <p className="text-sm text-rose-600 dark:text-rose-400">
              {lang === 'vi'
                ? `Ô ${parsed.error} chưa hợp lệ.`
                : `Cell ${parsed.error} is invalid.`}
            </p>
          )}
        </div>
      </div>

      {/* Stepper Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setVisibleSteps((v) => Math.min(v + 1, totalSteps))}
          disabled={!result || finished}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          <ChevronRight className="h-4 w-4" />
          <span>{lang === 'vi' ? 'Bước kế tiếp' : 'Next step'}</span>
        </button>
        <button
          type="button"
          onClick={() => setVisibleSteps(totalSteps)}
          disabled={!result || finished}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <FastForward className="h-4 w-4" />
          <span>{lang === 'vi' ? 'Chạy hết' : 'Run all'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{lang === 'vi' ? 'Về đầu' : 'Start over'}</span>
        </button>
        <span className="ml-auto text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
          {clampedSteps}/{totalSteps} {lang === 'vi' ? 'bước' : 'steps'}
        </span>
      </div>

      {/* Rendered Elimination Steps */}
      {result && clampedSteps > 0 && (
        <div className="space-y-3">
          {result.steps.slice(0, clampedSteps).map((step, idx) => (
            <div
              key={step.id}
              className={`rounded-xl border p-4 ${
                step.kind === 'contradiction'
                  ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/40'
                  : step.kind === 'swap'
                    ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800/70 dark:bg-amber-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  {lang === 'vi' ? `Bước ${idx + 1}` : `Step ${idx + 1}`}
                  {step.kind === 'swap' && (
                    <span className="ml-2 text-amber-700 dark:text-amber-300">
                      · {lang === 'vi' ? 'Đổi chỗ' : 'Swap'}
                    </span>
                  )}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                  <MathFormula tex={step.operationTex} display={false} />
                </span>
              </div>
              <div className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">
                <RichText text={step.description[lang]} />
              </div>
              <div className="mt-2 rounded-lg bg-slate-50 px-3 py-1 dark:bg-slate-800/60">
                <MathFormula
                  tex={rationalSysTex(step.matrix, lang, ['x', 'y', 'z'], step.useDecimalHint)}
                  display={true}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Final Back-substitution & Conclusion */}
      {result && finished && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {result.backSubLines.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {lang === 'vi' ? 'Giải ngược' : 'Back-substitution'}
              </div>
              {result.backSubLines.map((line, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                >
                  <RichText text={line.note[lang]} />
                </div>
              ))}
            </div>
          )}

          {result.kind === 'unique' && result.solution && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100">
              <div className="flex items-center gap-2 text-sm font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {lang === 'vi' ? 'Hệ có nghiệm duy nhất:' : 'Unique solution:'}
                </span>
              </div>
              <div className="mt-1">
                <MathFormula
                  tex={`(x; y; z) = ${formatTripleTex(result.solution, lang, decHint)}`}
                  display={true}
                />
              </div>
            </div>
          )}

          {result.kind === 'none' && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100">
              <div className="flex items-center gap-2 text-sm font-bold">
                <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                <span>
                  {lang === 'vi'
                    ? 'Kết luận: Hệ phương trình vô nghiệm.'
                    : 'Conclusion: The system has no solution.'}
                </span>
              </div>
            </div>
          )}

          {result.kind === 'infinite' && result.solutionSetTex && (
            <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
              <div className="text-sm font-bold">
                {lang === 'vi'
                  ? 'Kết luận: Hệ có vô số nghiệm.'
                  : 'Conclusion: The system has infinitely many solutions.'}
              </div>
              <MathFormula tex={result.solutionSetTex} display={true} />
              {result.freeVarNote && (
                <div className="text-xs opacity-90">
                  <RichText text={result.freeVarNote[lang]} />
                </div>
              )}
            </div>
          )}

          {result.kind !== 'none' && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowVerification((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>
                  {lang === 'vi'
                    ? result.kind === 'infinite'
                      ? 'Kiểm tra nghiệm (thử t = 0 và t = 1)'
                      : 'Kiểm tra nghiệm vào hệ ban đầu'
                    : result.kind === 'infinite'
                      ? 'Verify solution (test t = 0 and t = 1)'
                      : 'Verify solution in original system'}
                </span>
              </button>

              {verificationData && (
                <div className="mt-3 space-y-2">
                  {verificationData.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                    >
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        <MathFormula tex={item.label} display={false} />
                      </div>
                      {item.check.rows.map((r) => (
                        <div key={r.rowIndex} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span>
                            ({r.rowIndex + 1}){' '}
                            <MathFormula tex={`${r.lhsExprTex} = ${rToTex(r.lhsValue, lang, decHint)}`} display={false} />{' '}
                            = <MathFormula tex={rToTex(r.rhsValue, lang, decHint)} display={false} />
                          </span>
                          <span className={r.passed ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'font-bold text-rose-600'}>
                            {r.passed ? '✓' : '✗'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Three cases summary cards */}
      <div className="grid grid-cols-1 gap-2.5 pt-2 md:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-white p-3 dark:border-emerald-900 dark:bg-slate-900">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {lang === 'vi' ? 'Nghiệm duy nhất' : 'Unique solution'}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {lang === 'vi'
              ? 'Hệ dạng tam giác, mỗi bước tìm được một giá trị của ẩn (Ví dụ 3).'
              : 'Triangular system, each step gives one value of an unknown (Example 3).'}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-white p-3 dark:border-rose-900 dark:bg-slate-900">
          <div className="text-xs font-bold text-rose-700 dark:text-rose-400">
            {lang === 'vi' ? 'Vô nghiệm' : 'No solution'}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            <RichText
              text={
                lang === 'vi'
                  ? 'Xuất hiện đẳng thức vô lí, ví dụ $-1 = -5$ (Ví dụ 4).'
                  : 'An absurd equality appears, for example $-1 = -5$ (Example 4).'
              }
            />
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-white p-3 dark:border-amber-900 dark:bg-slate-900">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
            {lang === 'vi' ? 'Vô số nghiệm' : 'Infinitely many solutions'}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {lang === 'vi'
              ? 'Có hai phương trình giống nhau, hệ còn dạng hình thang (Ví dụ 5).'
              : 'Two equations are identical, leaving a trapezoidal system (Example 5).'}
          </p>
        </div>
      </div>
    </div>
  );
};
