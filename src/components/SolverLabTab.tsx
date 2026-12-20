import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  HelpCircle,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { Lang } from '../types';
import {
  evaluateTriple,
  formatTripleTex,
  generateSystemByKind,
  matrixHasDecimalInput,
  parseRawMatrix,
  rationalSysTex,
  solveSystem,
  type RawMatrix,
  type SolutionKind,
} from '../utils/gaussEngine';
import { parseRational, rEq, rToTex } from '../utils/rational';
import { MathFormula, RichText } from './MathText';

interface SolverLabTabProps {
  lang: Lang;
  initialMatrix?: RawMatrix | null;
}

const DEFAULT_LAB_MATRIX: RawMatrix = [
  ['1', '1', '1', '6'],
  ['2', '-1', '1', '3'],
  ['1', '2', '-1', '2'],
];

export const SolverLabTab: React.FC<SolverLabTabProps> = ({ lang, initialMatrix }) => {
  // Free solver state
  const [rawMatrix, setRawMatrix] = useState<RawMatrix>(() =>
    initialMatrix
      ? initialMatrix.map((r) => r.map((c) => String(c)))
      : DEFAULT_LAB_MATRIX.map((r) => [...r])
  );
  const [showSteps, setShowSteps] = useState(false);
  const [copied, setCopied] = useState(false);

  // Solution checker state for the free solver matrix
  const [checkTriple, setCheckTriple] = useState<string[]>(['1', '2', '3']);
  const [checkTriggered, setCheckTriggered] = useState(false);

  // Guessing game state
  const [guessState, setGuessState] = useState<{
    matrix: RawMatrix;
    actualKind: SolutionKind;
    picked: SolutionKind | null;
  }>(() => {
    const g = generateSystemByKind('unique', 'easy');
    return { matrix: g.matrix, actualKind: 'unique', picked: null };
  });
  const [streak, setStreak] = useState(0);
  const [fastMode, setFastMode] = useState(false);
  const [guessRound, setGuessRound] = useState(1);

  // Practice solving with checker state
  const [practiceDiff, setPracticeDiff] = useState<'easy' | 'hard'>('easy');
  const [practiceItem, setPracticeItem] = useState<RawMatrix>(() =>
    generateSystemByKind('unique', 'easy').matrix
  );
  const [pracInputs, setPracInputs] = useState<string[]>(['', '', '']);
  const [pracResult, setPracResult] = useState<'idle' | 'correct' | 'wrong' | 'invalid'>('idle');
  const [pracHintShown, setPracHintShown] = useState(false);
  const [pracSolShown, setPracSolShown] = useState(false);

  const decHint = useMemo(() => matrixHasDecimalInput(rawMatrix), [rawMatrix]);
  const parsed = useMemo(() => parseRawMatrix(rawMatrix), [rawMatrix]);
  const solveRes = useMemo(
    () => (parsed.matrix ? solveSystem(parsed.matrix, decHint) : null),
    [parsed.matrix, decHint]
  );

  const currentSystemTex = useMemo(
    () =>
      parsed.matrix
        ? rationalSysTex(parsed.matrix, lang, ['x', 'y', 'z'], decHint)
        : '',
    [parsed.matrix, lang, decHint]
  );

  const parsedCheckTriple = useMemo(() => {
    const vals = checkTriple.map((v) => parseRational(v));
    if (vals.some((v) => !v)) return null;
    return vals as [NonNullable<(typeof vals)[0]>, NonNullable<(typeof vals)[0]>, NonNullable<(typeof vals)[0]>];
  }, [checkTriple]);

  const checkEval = useMemo(() => {
    if (!checkTriggered || !parsed.matrix || !parsedCheckTriple) return null;
    return evaluateTriple(parsed.matrix, parsedCheckTriple, lang, decHint);
  }, [checkTriggered, parsed.matrix, parsedCheckTriple, lang, decHint]);

  const guessSolve = useMemo(() => {
    const p = parseRawMatrix(guessState.matrix);
    return p.matrix ? solveSystem(p.matrix, false) : null;
  }, [guessState.matrix]);

  const pracSolve = useMemo(() => {
    const p = parseRawMatrix(practiceItem);
    return p.matrix ? solveSystem(p.matrix, false) : null;
  }, [practiceItem]);

  const updateCell = (r: number, c: number, val: string) => {
    setRawMatrix((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row))
    );
    setCheckTriggered(false);
  };

  const handleCopyLatex = async () => {
    if (!currentSystemTex) return;
    try {
      await navigator.clipboard.writeText(`$$${currentSystemTex}$$`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleRandomSolver = () => {
    const kinds: SolutionKind[] = ['unique', 'none', 'infinite'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const g = generateSystemByKind(kind, 'easy');
    setRawMatrix(g.matrix.map((r) => r.map((c) => String(c))));
    setCheckTriggered(false);
  };

  const handleNextGuess = () => {
    const cycle: SolutionKind[] = ['unique', 'none', 'infinite'];
    const nextKind = cycle[guessRound % 3];
    const g = generateSystemByKind(nextKind, 'easy');
    setGuessState({ matrix: g.matrix, actualKind: nextKind, picked: null });
    setGuessRound((n) => n + 1);
  };

  const handlePickGuess = (choice: SolutionKind) => {
    if (guessState.picked !== null) return;
    setGuessState((prev) => ({ ...prev, picked: choice }));
    if (choice === guessState.actualKind) {
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNewPractice = (diff: 'easy' | 'hard' = practiceDiff) => {
    setPracticeDiff(diff);
    setPracticeItem(generateSystemByKind('unique', diff).matrix);
    setPracInputs(['', '', '']);
    setPracResult('idle');
    setPracHintShown(false);
    setPracSolShown(false);
  };

  const handleCheckPractice = () => {
    if (!pracSolve?.solution) return;
    const vals = pracInputs.map((v) => parseRational(v));
    if (vals.some((v) => !v)) {
      setPracResult('invalid');
      return;
    }
    const ok =
      rEq(vals[0]!, pracSolve.solution[0]) &&
      rEq(vals[1]!, pracSolve.solution[1]) &&
      rEq(vals[2]!, pracSolve.solution[2]);
    setPracResult(ok ? 'correct' : 'wrong');
  };

  return (
    <div className="space-y-6">
      {/* 1. Free Solver */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'vi'
                ? 'Bộ giải hệ phương trình bậc nhất ba ẩn tự do'
                : 'Free 3×3 Linear System Solver'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {lang === 'vi'
                ? 'Gõ số nguyên, số thập phân (dấu phẩy/chấm) hoặc phân số a/b. Kéo thanh trượt để quan sát hệ thay đổi tức thì.'
                : 'Enter integers, decimals, or fractions (a/b). Adjust sliders to watch the system and solution update live.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleRandomSolver}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Ngẫu nhiên' : 'Random'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLatex}
              disabled={!currentSystemTex}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{lang === 'vi' ? 'Chép LaTeX' : 'Copy LaTeX'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRawMatrix(DEFAULT_LAB_MATRIX.map((r) => [...r]));
                setShowSteps(false);
                setCheckTriggered(false);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {/* Inputs + Sliders */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-2.5">
            {[0, 1, 2].map((r) => (
              <div
                key={r}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'vi' ? `Phương trình ${r + 1}` : `Equation ${r + 1}`}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[0, 1, 2, 3].map((c) => {
                    const numVal = Number(String(rawMatrix[r][c]).replace(',', '.'));
                    const sliderVal = Number.isFinite(numVal)
                      ? Math.max(-9, Math.min(9, Math.round(numVal)))
                      : 0;
                    const label = ['a', 'b', 'c', 'd'][c] + (r + 1);
                    return (
                      <div key={c} className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={String(rawMatrix[r][c])}
                          onChange={(e) => updateCell(r, c, e.target.value)}
                          className="min-h-[36px] w-full rounded-md border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <input
                          type="range"
                          min={-9}
                          max={9}
                          step={1}
                          aria-label={`${label} slider`}
                          value={sliderVal}
                          onChange={(e) => updateCell(r, c, e.target.value)}
                          className="h-1.5 w-full cursor-pointer accent-sky-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Live System + Status */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {lang === 'vi' ? 'Hệ phương trình hiện tại' : 'Current system'}
              </div>
              {parsed.matrix ? (
                <div className="rounded-lg bg-white p-3 dark:bg-slate-900">
                  <MathFormula tex={currentSystemTex} display={true} />
                </div>
              ) : (
                <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {lang === 'vi'
                    ? `Ô ${parsed.error} chưa hợp lệ.`
                    : `Cell ${parsed.error} is invalid.`}
                </p>
              )}
            </div>

            {solveRes && (
              <div
                className={`space-y-1.5 rounded-xl border p-3.5 text-sm ${
                  solveRes.kind === 'unique'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                    : solveRes.kind === 'none'
                      ? 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100'
                      : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {solveRes.kind === 'unique' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  {solveRes.kind === 'none' && <XCircle className="h-4 w-4 text-rose-600" />}
                  {solveRes.kind === 'infinite' && <HelpCircle className="h-4 w-4 text-amber-600" />}
                  <span>
                    {solveRes.kind === 'unique'
                      ? lang === 'vi'
                        ? 'Nghiệm duy nhất'
                        : 'Unique solution'
                      : solveRes.kind === 'none'
                        ? lang === 'vi'
                          ? 'Vô nghiệm'
                          : 'No solution'
                        : lang === 'vi'
                          ? 'Vô số nghiệm'
                          : 'Infinitely many solutions'}
                  </span>
                </div>

                {solveRes.kind === 'unique' && solveRes.solution && (
                  <MathFormula
                    tex={`(x; y; z) = ${formatTripleTex(solveRes.solution, lang, decHint)}`}
                    display={true}
                  />
                )}
                {solveRes.kind === 'infinite' && solveRes.solutionSetTex && (
                  <MathFormula tex={solveRes.solutionSetTex} display={true} />
                )}

                <p className="text-xs opacity-90">
                  {lang === 'vi'
                    ? `Hạng ma trận hệ số = ${solveRes.rankCoeff}, hạng ma trận mở rộng = ${solveRes.rankAug} → `
                    : `Coeff rank = ${solveRes.rankCoeff}, augmented rank = ${solveRes.rankAug} → `}
                  {solveRes.rankCoeff === 3 && solveRes.rankAug === 3
                    ? lang === 'vi'
                      ? 'bằng 3 nên có nghiệm duy nhất.'
                      : 'both equal 3, so unique solution.'
                    : solveRes.rankCoeff < solveRes.rankAug
                      ? lang === 'vi'
                        ? 'hạng hệ số nhỏ hơn nên vô nghiệm.'
                        : 'coeff rank < augmented rank, so no solution.'
                      : lang === 'vi'
                        ? 'bằng nhau và nhỏ hơn 3 nên vô số nghiệm.'
                        : 'equal and less than 3, so infinitely many solutions.'}
                </p>

                <button
                  type="button"
                  onClick={() => setShowSteps((v) => !v)}
                  className="mt-1 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-white dark:bg-slate-900 dark:text-slate-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {showSteps
                      ? lang === 'vi'
                        ? 'Ẩn các bước Gauss'
                        : 'Hide Gaussian steps'
                      : lang === 'vi'
                        ? 'Xem các bước Gauss'
                        : 'Show Gaussian steps'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Gaussian steps */}
        {showSteps && solveRes && (
          <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            {solveRes.steps.map((s, idx) => (
              <div
                key={s.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {lang === 'vi' ? `Bước ${idx + 1}` : `Step ${idx + 1}`}
                  </span>
                  <MathFormula tex={s.operationTex} display={false} />
                </div>
                <div className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  <RichText text={s.description[lang]} />
                </div>
                <MathFormula
                  tex={rationalSysTex(s.matrix, lang, ['x', 'y', 'z'], s.useDecimalHint)}
                  display={true}
                />
              </div>
            ))}
          </div>
        )}

        {/* Inline Solution Checker for Free Solver System */}
        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            {lang === 'vi'
              ? 'Kiểm tra một bộ ba (x; y; z) vào hệ trên'
              : 'Test a triple (x; y; z) in the system above'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['x', 'y', 'z'] as const).map((lbl, idx) => (
              <label key={lbl} className="flex items-center gap-1.5 text-sm font-semibold">
                <span>{lbl} =</span>
                <input
                  type="text"
                  value={checkTriple[idx]}
                  onChange={(e) => {
                    setCheckTriple((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)));
                    setCheckTriggered(false);
                  }}
                  className="min-h-[38px] w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => setCheckTriggered(true)}
              className="min-h-[38px] rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              {lang === 'vi' ? 'Kiểm tra' : 'Check'}
            </button>
          </div>
          {checkEval && (
            <div className="mt-2.5 space-y-1.5">
              {checkEval.rows.map((r) => (
                <div
                  key={r.rowIndex}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                    r.passed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                  }`}
                >
                  <span>
                    ({r.rowIndex + 1}){' '}
                    <MathFormula tex={`${r.lhsExprTex} = ${rToTex(r.lhsValue, lang, decHint)}`} display={false} />{' '}
                    | {lang === 'vi' ? 'VP:' : 'RHS:'}{' '}
                    <MathFormula tex={rToTex(r.rhsValue, lang, decHint)} display={false} />
                  </span>
                  <span className="font-bold">{r.passed ? '✓' : '✗'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Guessing Game */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'vi' ? 'Trò chơi đoán số nghiệm' : 'Guess the number of solutions'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {lang === 'vi'
                ? 'Quan sát hệ số và dự đoán hệ có nghiệm duy nhất, vô nghiệm hay vô số nghiệm.'
                : 'Inspect the coefficients and predict whether the system has a unique solution, no solution, or infinitely many.'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="tabular-nums text-sky-700 dark:text-sky-400">
              {lang === 'vi' ? 'Chuỗi đúng:' : 'Streak:'} {streak}
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={fastMode}
                onChange={(e) => setFastMode(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              <span>{lang === 'vi' ? 'Chơi nhanh (ẩn lời giải)' : 'Fast mode'}</span>
            </label>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
          {parseRawMatrix(guessState.matrix).matrix && (
            <MathFormula
              tex={rationalSysTex(parseRawMatrix(guessState.matrix).matrix!, lang, ['x', 'y', 'z'], false)}
              display={true}
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { k: 'unique', vi: 'Nghiệm duy nhất', en: 'Unique solution' },
              { k: 'none', vi: 'Vô nghiệm', en: 'No solution' },
              { k: 'infinite', vi: 'Vô số nghiệm', en: 'Infinitely many' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.k}
              type="button"
              onClick={() => handlePickGuess(opt.k)}
              disabled={guessState.picked !== null}
              className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                guessState.picked === null
                  ? 'border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                  : opt.k === guessState.actualKind
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100'
                    : opt.k === guessState.picked
                      ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              {opt[lang]}
            </button>
          ))}
        </div>

        {guessState.picked !== null && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-sm font-bold ${
                  guessState.picked === guessState.actualKind
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {guessState.picked === guessState.actualKind
                  ? lang === 'vi'
                    ? '✓ Chính xác!'
                    : '✓ Correct!'
                  : lang === 'vi'
                    ? '✗ Chưa đúng.'
                    : '✗ Not quite.'}
              </span>
              <button
                type="button"
                onClick={handleNextGuess}
                className="min-h-[38px] rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                {lang === 'vi' ? 'Hệ tiếp theo' : 'Next system'}
              </button>
            </div>
            {!fastMode && guessSolve && (
              <div className="space-y-2">
                {guessSolve.steps.map((s, idx) => (
                  <div key={s.id} className="text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-bold">
                      {lang === 'vi' ? `B${idx + 1}: ` : `S${idx + 1}: `}
                    </span>
                    <RichText text={s.description[lang]} paragraphClassName="inline" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Practice Solving with Checker */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'vi' ? 'Luyện giải có kiểm tra' : 'Practice solving with checker'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {lang === 'vi'
                ? 'Giải hệ trên giấy rồi nhập bộ ba nghiệm nguyên (x; y; z) để kiểm tra.'
                : 'Solve the system on paper, then enter the integer triple (x; y; z) to check.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleNewPractice('easy')}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                practiceDiff === 'easy'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {lang === 'vi' ? 'Dễ' : 'Easy'}
            </button>
            <button
              type="button"
              onClick={() => handleNewPractice('hard')}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                practiceDiff === 'hard'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {lang === 'vi' ? 'Khó' : 'Hard'}
            </button>
            <button
              type="button"
              onClick={() => handleNewPractice(practiceDiff)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Đổi đề' : 'New'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
          {parseRawMatrix(practiceItem).matrix && (
            <MathFormula
              tex={rationalSysTex(parseRawMatrix(practiceItem).matrix!, lang, ['x', 'y', 'z'], false)}
              display={true}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['x', 'y', 'z'] as const).map((lbl, idx) => (
            <label key={lbl} className="flex items-center gap-1.5 text-sm font-semibold">
              <span>{lbl} =</span>
              <input
                type="text"
                value={pracInputs[idx]}
                onChange={(e) => {
                  setPracInputs((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)));
                  setPracResult('idle');
                }}
                className="min-h-[42px] w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
          ))}
          <button
            type="button"
            onClick={handleCheckPractice}
            className="min-h-[42px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            {lang === 'vi' ? 'Kiểm tra' : 'Check'}
          </button>
          <button
            type="button"
            onClick={() => setPracHintShown(true)}
            className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {lang === 'vi' ? 'Gợi ý bước đầu' : 'First-step hint'}
          </button>
          <button
            type="button"
            onClick={() => setPracSolShown((v) => !v)}
            className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {lang === 'vi' ? 'Xem lời giải' : 'Show solution'}
          </button>
        </div>

        {pracResult === 'correct' && (
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            ✓ {lang === 'vi' ? 'Chính xác! Làm tốt lắm.' : 'Correct! Great job.'}
          </div>
        )}
        {pracResult === 'wrong' && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            ✗ {lang === 'vi' ? 'Chưa đúng. Hãy thử gợi ý hoặc kiểm tra lại phép tính.' : 'Not quite. Try the hint or recheck your arithmetic.'}
          </div>
        )}
        {pracResult === 'invalid' && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            {lang === 'vi' ? 'Vui lòng nhập đủ 3 số hợp lệ.' : 'Please enter 3 valid numbers.'}
          </div>
        )}

        {pracHintShown && pracSolve && pracSolve.steps.length > 0 && (
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
            <div className="font-bold">{lang === 'vi' ? 'Gợi ý bước đầu:' : 'First step hint:'}</div>
            <div className="mt-1">
              <RichText text={pracSolve.steps[0].description[lang]} />
            </div>
          </div>
        )}

        {pracSolShown && pracSolve && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
            {pracSolve.steps.map((s, idx) => (
              <div key={s.id} className="text-xs text-slate-700 dark:text-slate-300">
                <div className="font-bold">
                  {lang === 'vi' ? `Bước ${idx + 1}:` : `Step ${idx + 1}:`}{' '}
                  <RichText text={s.description[lang]} paragraphClassName="inline" />
                </div>
                <MathFormula
                  tex={rationalSysTex(s.matrix, lang, ['x', 'y', 'z'], false)}
                  display={true}
                />
              </div>
            ))}
            {pracSolve.solution && (
              <div className="pt-1 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {lang === 'vi' ? 'Đáp số: ' : 'Solution: '}
                <MathFormula tex={formatTripleTex(pracSolve.solution, lang, false)} display={false} />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
