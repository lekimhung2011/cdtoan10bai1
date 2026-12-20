import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { Lang } from '../../types';
import {
  CHECK_PRESETS,
  evaluateTriple,
  matrixHasDecimalInput,
  parseRawMatrix,
  rationalSysTex,
  type RawCell,
  type RawMatrix,
} from '../../utils/gaussEngine';
import { parseRational, rToTex } from '../../utils/rational';
import { MathFormula, RichText } from '../MathText';

interface CheckCanvasProps {
  lang: Lang;
}

interface ClassifyItem {
  tex: string;
  isLinear: boolean;
  reason: { vi: string; en: string };
}

const CLASSIFY_ITEMS: ClassifyItem[] = [
  {
    tex: '2x - y + 3z = 5',
    isLinear: true,
    reason: {
      vi: 'Cả ba ẩn $x, y, z$ đều có bậc $1$ và không nhân với nhau.',
      en: 'All three unknowns $x, y, z$ appear to the first power only.',
    },
  },
  {
    tex: 'x^2 + y - z = 1',
    isLinear: false,
    reason: {
      vi: 'Chứa $x^2$ (bậc $2$) nên không phải phương trình bậc nhất.',
      en: 'Contains $x^2$ (degree $2$), so it is not linear.',
    },
  },
  {
    tex: 'xy + z = 2',
    isLinear: false,
    reason: {
      vi: 'Chứa tích $xy$ của hai ẩn nên không phải phương trình bậc nhất.',
      en: 'Contains the product $xy$ of two unknowns, so it is not linear.',
    },
  },
  {
    tex: '\\dfrac{1}{x} + y + z = 3',
    isLinear: false,
    reason: {
      vi: 'Chứa $\\dfrac{1}{x}$ (ẩn ở mẫu số) nên không phải phương trình bậc nhất.',
      en: 'Contains $\\dfrac{1}{x}$ (unknown in the denominator), so it is not linear.',
    },
  },
  {
    tex: '-x + 2y + 4z^2 = -1',
    isLinear: false,
    reason: {
      vi: 'Chứa $z^2$ (giống Ví dụ 1a) nên không phải phương trình bậc nhất.',
      en: 'Contains $z^2$ (just like Example 1a), so it is not linear.',
    },
  },
  {
    tex: '3x - 2z = -7',
    isLinear: true,
    reason: {
      vi: 'Đúng! Hệ số của $y$ bằng $0$, vẫn là dạng $ax + by + cz = d$ với $a, b, c$ không đồng thời bằng $0$.',
      en: 'Correct! The coefficient of $y$ is $0$; it still has the form $ax + by + cz = d$.',
    },
  },
  {
    tex: 'x + y + z = 0',
    isLinear: true,
    reason: {
      vi: 'Đúng! Ba hệ số là $1, 1, 1$ và vế phải bằng $0$ vẫn hợp lệ.',
      en: 'Correct! Coefficients are $1, 1, 1$ and the constant term $0$ is valid.',
    },
  },
  {
    tex: '\\sqrt{x} + y = 1',
    isLinear: false,
    reason: {
      vi: 'Chứa $\\sqrt{x}$ nên không phải phương trình bậc nhất ba ẩn.',
      en: 'Contains $\\sqrt{x}$, so it is not a linear equation in three unknowns.',
    },
  },
];

export const CheckCanvas: React.FC<CheckCanvasProps> = ({ lang }) => {
  const [rawMatrix, setRawMatrix] = useState<RawMatrix>(() =>
    CHECK_PRESETS[0].matrix.map((r) => r.map((c) => String(c)))
  );
  const [triple, setTriple] = useState<string[]>(() =>
    CHECK_PRESETS[0].triple.map((c) => String(c))
  );
  const [checked, setChecked] = useState(true);

  // Mini-game state
  const [gameIdx, setGameIdx] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gameAnswer, setGameAnswer] = useState<boolean | null>(null);
  const [gameFinished, setGameFinished] = useState(false);

  const parsedMatrix = useMemo(() => parseRawMatrix(rawMatrix), [rawMatrix]);
  const parsedTriple = useMemo(() => {
    const vals = triple.map((t) => parseRational(t));
    if (vals.some((v) => !v)) return null;
    return vals as [NonNullable<(typeof vals)[0]>, NonNullable<(typeof vals)[0]>, NonNullable<(typeof vals)[0]>];
  }, [triple]);

  const decHint = useMemo(() => matrixHasDecimalInput(rawMatrix), [rawMatrix]);

  const evalResult = useMemo(() => {
    if (!parsedMatrix.matrix || !parsedTriple) return null;
    return evaluateTriple(parsedMatrix.matrix, parsedTriple, lang, decHint);
  }, [parsedMatrix.matrix, parsedTriple, lang, decHint]);

  const updateCell = (r: number, c: number, val: string) => {
    setRawMatrix((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)));
  };

  const loadPreset = (matrix: RawMatrix, tri: RawCell[]) => {
    setRawMatrix(matrix.map((r) => r.map((c) => String(c))));
    setTriple(tri.map((c) => String(c)));
    setChecked(true);
  };

  const handleReset = () => {
    loadPreset(CHECK_PRESETS[0].matrix, CHECK_PRESETS[0].triple);
    setGameIdx(0);
    setGameScore(0);
    setGameAnswer(null);
    setGameFinished(false);
  };

  const currentItem = CLASSIFY_ITEMS[gameIdx];

  const handleGameChoice = (choiceIsLinear: boolean) => {
    if (gameAnswer !== null) return;
    setGameAnswer(choiceIsLinear);
    if (choiceIsLinear === currentItem.isLinear) {
      setGameScore((s) => s + 1);
    }
  };

  const handleNextGame = () => {
    if (gameIdx + 1 >= CLASSIFY_ITEMS.length) {
      setGameFinished(true);
    } else {
      setGameIdx((i) => i + 1);
      setGameAnswer(null);
    }
  };

  const handleRestartGame = () => {
    setGameIdx(0);
    setGameScore(0);
    setGameAnswer(null);
    setGameFinished(false);
  };

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            {lang === 'vi'
              ? 'Thực hành: Kiểm tra bộ ba có phải nghiệm của hệ không'
              : 'Interactive: Test whether a triple solves the system'}
          </h4>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'vi'
              ? 'Chỉnh sửa các hệ số hoặc chọn mẫu trong SGK, rồi bấm “Thay vào” để kiểm tra từng phương trình.'
              : 'Edit coefficients or choose a textbook preset, then press “Substitute” to test every equation.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      {/* Preset buttons */}
      <div className="flex flex-wrap gap-1.5">
        {CHECK_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPreset(p.matrix, p.triple)}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500"
          >
            {p.label[lang]}
          </button>
        ))}
      </div>

      {/* Matrix input + Live KaTeX preview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            {lang === 'vi' ? 'Hệ số 3 phương trình (ax + by + cz = d)' : 'Coefficients (ax + by + cz = d)'}
          </div>
          <div className="space-y-1.5">
            {[0, 1, 2].map((r) => (
              <div key={r} className="grid grid-cols-[1fr_1fr_1fr_auto_1fr] items-center gap-1.5">
                {[0, 1, 2].map((c) => (
                  <label key={c} className="block">
                    <span className="sr-only">{`E${r + 1} ${['a', 'b', 'c'][c]}`}</span>
                    <input
                      type="text"
                      value={String(rawMatrix[r][c])}
                      onChange={(e) => updateCell(r, c, e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                ))}
                <span className="text-center text-sm font-bold text-slate-400">=</span>
                <label className="block">
                  <span className="sr-only">{`E${r + 1} d`}</span>
                  <input
                    type="text"
                    value={String(rawMatrix[r][3])}
                    onChange={(e) => updateCell(r, 3, e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Bộ ba cần kiểm tra (x₀; y₀; z₀)' : 'Candidate triple (x₀; y₀; z₀)'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['x₀', 'y₀', 'z₀'] as const).map((label, idx) => (
                <label key={label} className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <span>{label} =</span>
                  <input
                    type="text"
                    value={triple[idx]}
                    onChange={(e) =>
                      setTriple((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    className="min-h-[40px] w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
              ))}
              <button
                type="button"
                onClick={() => setChecked(true)}
                className="min-h-[40px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                {lang === 'vi' ? 'Thay vào' : 'Substitute'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'Hệ phương trình hiện tại' : 'Current system'}
          </div>
          {parsedMatrix.matrix ? (
            <MathFormula tex={rationalSysTex(parsedMatrix.matrix, lang, ['x', 'y', 'z'], decHint)} display={true} />
          ) : (
            <p className="text-sm text-rose-600 dark:text-rose-400">
              {lang === 'vi'
                ? `Ô nhập ${parsedMatrix.error} chưa hợp lệ. Hãy nhập số nguyên, số thập phân hoặc phân số (vd: 1/2).`
                : `Invalid input at cell ${parsedMatrix.error}. Enter an integer, decimal, or fraction (e.g. 1/2).`}
            </p>
          )}
        </div>
      </div>

      {/* Verification output */}
      {checked && parsedMatrix.matrix && parsedTriple && evalResult && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-2">
            {evalResult.rows.map((row) => (
              <div
                key={row.rowIndex}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${
                  row.passed
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-100'
                    : 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-800/80 dark:bg-rose-950/40 dark:text-rose-100'
                }`}
              >
                <div className="min-w-0">
                  <span className="mr-2 text-xs font-semibold opacity-75">
                    ({row.rowIndex + 1})
                  </span>
                  <MathFormula
                    tex={`${row.lhsExprTex} = ${rToTex(row.lhsValue, lang, decHint)}`}
                    display={false}
                  />
                  <span className="mx-2 text-xs opacity-60">|</span>
                  <span className="text-xs font-semibold">
                    {lang === 'vi' ? 'VP:' : 'RHS:'}{' '}
                    <MathFormula tex={rToTex(row.rhsValue, lang, decHint)} display={false} />
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold">
                  {row.passed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>✓ {lang === 'vi' ? 'Đúng' : 'True'}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      <span>✗ {lang === 'vi' ? 'Sai' : 'False'}</span>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
          <div
            className={`mt-2 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold ${
              evalResult.allPassed
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100'
                : 'bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-100'
            }`}
          >
            {evalResult.allPassed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <XCircle className="h-5 w-5 shrink-0" />
            )}
            <span>
              {evalResult.allPassed
                ? lang === 'vi'
                  ? `Kết luận: (${triple.join('; ')}) LÀ nghiệm của hệ phương trình.`
                  : `Conclusion: (${triple.join('; ')}) IS a solution of the system.`
                : lang === 'vi'
                  ? `Kết luận: (${triple.join('; ')}) KHÔNG phải nghiệm của hệ (chỉ cần 1 phương trình sai).`
                  : `Conclusion: (${triple.join('; ')}) is NOT a solution (one failing equation rules it out).`}
            </span>
          </div>
        </div>
      )}

      {checked && !parsedTriple && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {lang === 'vi'
            ? 'Bộ ba (x₀; y₀; z₀) có giá trị chưa hợp lệ.'
            : 'Candidate triple (x₀; y₀; z₀) contains an invalid value.'}
        </p>
      )}

      {/* Mini-game: Is it a linear equation in three unknowns? */}
      <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-sm font-bold text-slate-900 dark:text-white">
            {lang === 'vi'
              ? 'Trò chơi nhỏ: Có phải phương trình bậc nhất ba ẩn?'
              : 'Mini-game: Is it a linear equation in three unknowns?'}
          </h5>
          <div className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
            {lang === 'vi' ? 'Điểm:' : 'Score:'} {gameScore}/{CLASSIFY_ITEMS.length} ·{' '}
            {Math.min(gameIdx + 1, CLASSIFY_ITEMS.length)}/{CLASSIFY_ITEMS.length}
          </div>
        </div>

        {gameFinished ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'vi'
                ? `Hoàn thành! Bạn trả lời đúng ${gameScore}/${CLASSIFY_ITEMS.length} phương trình.`
                : `Done! You got ${gameScore}/${CLASSIFY_ITEMS.length} equations right.`}
            </div>
            <button
              type="button"
              onClick={handleRestartGame}
              className="min-h-[40px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              {lang === 'vi' ? 'Chơi lại' : 'Play again'}
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="rounded-lg bg-slate-50 py-3 text-center dark:bg-slate-800/70">
              <MathFormula tex={currentItem.tex} display={true} />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleGameChoice(true)}
                disabled={gameAnswer !== null}
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-sky-400 hover:bg-sky-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                ✓ {lang === 'vi' ? 'Bậc nhất ba ẩn' : 'Linear in 3 unknowns'}
              </button>
              <button
                type="button"
                onClick={() => handleGameChoice(false)}
                disabled={gameAnswer !== null}
                className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                ✗ {lang === 'vi' ? 'Không phải' : 'Not linear'}
              </button>
            </div>

            {gameAnswer !== null && (
              <div
                className={`rounded-lg border p-3 text-sm ${
                  gameAnswer === currentItem.isLinear
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100'
                }`}
              >
                <div className="font-bold">
                  {gameAnswer === currentItem.isLinear
                    ? `✓ ${lang === 'vi' ? 'Chính xác!' : 'Correct!'}`
                    : `✗ ${lang === 'vi' ? 'Chưa đúng!' : 'Not quite!'}`}
                </div>
                <div className="mt-1 text-xs">
                  <RichText text={currentItem.reason[lang]} />
                </div>
                <button
                  type="button"
                  onClick={handleNextGame}
                  className="mt-3 min-h-[38px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  {gameIdx + 1 >= CLASSIFY_ITEMS.length
                    ? lang === 'vi'
                      ? 'Xem kết quả'
                      : 'See result'
                    : lang === 'vi'
                      ? 'Câu tiếp theo'
                      : 'Next equation'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
