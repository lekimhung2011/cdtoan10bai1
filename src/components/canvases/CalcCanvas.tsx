import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Square } from 'lucide-react';
import type { Lang } from '../../types';
import {
  buildCalculatorKeySequence,
  CALC_PRESETS,
  matrixHasDecimalInput,
  parseRawMatrix,
  solveSystem,
  type RawMatrix,
} from '../../utils/gaussEngine';
import { rToTex } from '../../utils/rational';
import { MathFormula } from '../MathText';

interface CalcCanvasProps {
  lang: Lang;
}

const KEY_ROWS = [
  ['MODE', '◄', '►', '='],
  ['7', '8', '9', '(-)'],
  ['4', '5', '6', '.'],
  ['1', '2', '3', '0'],
];

export const CalcCanvas: React.FC<CalcCanvasProps> = ({ lang }) => {
  const [rawMatrix, setRawMatrix] = useState<RawMatrix>(() =>
    CALC_PRESETS[0].matrix.map((r) => r.map((c) => String(c))) // HĐ4 default
  );
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [keyStepIdx, setKeyStepIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [resultViewIdx, setResultViewIdx] = useState<number>(-1); // -1 = matrix entry, 0 = X, 1 = Y, 2 = Z
  const [enteredCount, setEnteredCount] = useState<number>(12); // how many cells shown filled on LCD
  const timerRef = useRef<number | null>(null);

  const keySequence = useMemo(() => buildCalculatorKeySequence(rawMatrix), [rawMatrix]);
  const parsed = useMemo(() => parseRawMatrix(rawMatrix), [rawMatrix]);
  const decHint = useMemo(() => matrixHasDecimalInput(rawMatrix), [rawMatrix]);
  const solveRes = useMemo(
    () => (parsed.matrix ? solveSystem(parsed.matrix, decHint) : null),
    [parsed.matrix, decHint]
  );

  const clearAnim = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => clearAnim();
  }, []);

  const loadPreset = (m: RawMatrix) => {
    clearAnim();
    setRawMatrix(m.map((r) => r.map((c) => String(c))));
    setActiveKey(null);
    setKeyStepIdx(-1);
    setResultViewIdx(-1);
    setEnteredCount(12);
  };

  const playHd4Animation = () => {
    clearAnim();
    const hd4 = CALC_PRESETS[0].matrix;
    setRawMatrix(hd4.map((r) => r.map((c) => String(c))));
    const seq = buildCalculatorKeySequence(hd4);
    let idx = 0;
    let eqSeen = 0;
    setIsPlaying(true);
    setEnteredCount(0);
    setResultViewIdx(-1);

    const stepFn = () => {
      if (idx >= seq.length) {
        clearAnim();
        setActiveKey(null);
        setResultViewIdx(0);
        return;
      }
      const k = seq[idx];
      setActiveKey(k);
      setKeyStepIdx(idx);
      if (k === '=' && idx >= 3) {
        eqSeen++;
        if (eqSeen <= 12) {
          setEnteredCount(eqSeen);
        } else {
          setResultViewIdx(0);
        }
      }
      idx++;
    };

    stepFn();
    timerRef.current = window.setInterval(stepFn, 360);
  };

  const handleVirtualKey = (key: string) => {
    setActiveKey(key);
    setTimeout(() => setActiveKey(null), 160);
    if (!solveRes) return;
    if (key === '=') {
      if (solveRes.kind === 'unique') {
        setResultViewIdx((prev) => (prev < 0 ? 0 : (prev + 1) % 3));
      } else {
        setResultViewIdx(0);
      }
    } else if (key === '►') {
      if (solveRes.kind === 'unique') {
        setResultViewIdx((prev) => (prev < 0 ? 0 : Math.min(2, prev + 1)));
      }
    } else if (key === '◄') {
      if (solveRes.kind === 'unique') {
        setResultViewIdx((prev) => (prev <= 0 ? -1 : prev - 1));
      }
    } else if (key === 'MODE') {
      setResultViewIdx(-1);
    }
  };

  const updateCell = (r: number, c: number, val: string) => {
    clearAnim();
    setRawMatrix((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row))
    );
    setEnteredCount(12);
    setResultViewIdx(-1);
  };

  const handleReset = () => {
    loadPreset(CALC_PRESETS[0].matrix);
  };

  const currentVarLabel = resultViewIdx === 0 ? 'X' : resultViewIdx === 1 ? 'Y' : 'Z';
  const currentSolutionTex =
    solveRes?.kind === 'unique' && solveRes.solution && resultViewIdx >= 0
      ? rToTex(solveRes.solution[resultViewIdx], 'en', false)
      : '';

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            {lang === 'vi'
              ? 'Mô phỏng máy tính cầm tay (MODE 5 2)'
              : 'Handheld calculator simulator (MODE 5 2)'}
          </h4>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'vi'
              ? 'Thứ tự phím theo dòng Casio fx-580VN X (có thể khác ở dòng máy khác). Trong bài thi phải trình bày bằng phương pháp Gauss.'
              : 'Key sequence follows Casio fx-580VN X (other models may differ). In exams, always write out Gaussian elimination.'}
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

      {/* Presets + Animation button */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={isPlaying ? clearAnim : playHd4Animation}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors ${
            isPlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'
          }`}
        >
          {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          <span>
            {isPlaying
              ? lang === 'vi'
                ? 'Dừng hoạt hình'
                : 'Stop animation'
              : lang === 'vi'
                ? 'Phát hoạt hình HĐ4'
                : 'Animate Activity 4'}
          </span>
        </button>
        {CALC_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPreset(p.matrix)}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {p.label[lang]}
          </button>
        ))}
      </div>

      {/* Two-zone layout: Virtual Calculator + Matrix Input */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[310px_1fr]">
        {/* Virtual Calculator Body */}
        <div className="mx-auto w-full max-w-[320px] rounded-2xl border border-slate-300 bg-slate-800 p-3.5 shadow-lg dark:border-slate-600 dark:bg-slate-950">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-300">
            <span>EQN · 3-UNKNOWN</span>
            <span>fx-SIM</span>
          </div>

          {/* LCD Screen */}
          <div className="min-h-[126px] rounded-lg border-2 border-slate-600 bg-[#d8e3cd] p-2.5 font-mono text-slate-900 shadow-inner">
            <div className="mb-1 flex items-center justify-between text-[10px] text-slate-600">
              <span>{resultViewIdx < 0 ? 'a_nX+b_nY+c_nZ=d_n' : 'SOLVE RESULT'}</span>
              <span>{activeKey ? `KEY: ${activeKey}` : 'READY'}</span>
            </div>

            {resultViewIdx >= 0 && solveRes ? (
              solveRes.kind === 'unique' ? (
                <div className="flex h-[82px] flex-col items-center justify-center">
                  <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <span>{currentVarLabel} =</span>
                    <MathFormula tex={currentSolutionTex} display={false} />
                  </div>
                  <div className="mt-2 text-[10px] text-slate-600">
                    {lang === 'vi'
                      ? 'Bấm = để chuyển X → Y → Z'
                      : 'Press = to cycle X → Y → Z'}
                  </div>
                </div>
              ) : solveRes.kind === 'none' ? (
                <div className="flex h-[82px] flex-col items-center justify-center text-center">
                  <div className="text-lg font-bold tracking-tight text-slate-900">
                    No-Solution
                  </div>
                  <div className="mt-1 text-[10px] text-slate-700">
                    {lang === 'vi' ? 'Hệ phương trình vô nghiệm' : 'System has no solution'}
                  </div>
                </div>
              ) : (
                <div className="flex h-[82px] flex-col items-center justify-center text-center">
                  <div className="text-lg font-bold tracking-tight text-slate-900">
                    Infinite Sol
                  </div>
                  <div className="mt-1 text-[10px] text-slate-700">
                    {lang === 'vi' ? 'Hệ có vô số nghiệm' : 'Infinitely many solutions'}
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-bold text-slate-600">
                  <span>a</span>
                  <span>b</span>
                  <span>c</span>
                  <span>d</span>
                </div>
                {[0, 1, 2].map((r) => (
                  <div key={r} className="grid grid-cols-4 gap-1 text-center text-xs tabular-nums">
                    {[0, 1, 2, 3].map((c) => {
                      const flatIdx = r * 4 + c;
                      const filled = flatIdx < enteredCount;
                      return (
                        <div
                          key={c}
                          className={`rounded border px-1 py-0.5 ${
                            filled
                              ? 'border-slate-500/40 bg-[#c9d7bc] font-bold'
                              : 'border-slate-500/20 text-slate-500'
                          }`}
                        >
                          {filled ? String(rawMatrix[r][c]) : '0'}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Virtual Keypad */}
          <div className="mt-3 space-y-1.5">
            {KEY_ROWS.map((row, ri) => (
              <div key={ri} className="grid grid-cols-4 gap-1.5">
                {row.map((k) => {
                  const isLit = activeKey === k;
                  const isEquals = k === '=';
                  const isMode = k === 'MODE';
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleVirtualKey(k)}
                      className={`min-h-[40px] rounded-lg text-xs font-bold transition-transform active:scale-95 ${
                        isLit
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200'
                          : isEquals
                            ? 'bg-sky-600 text-white hover:bg-sky-500'
                            : isMode
                              ? 'bg-slate-600 text-white hover:bg-slate-500'
                              : 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Custom System Input + Key Sequence Display */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Thử với hệ của bạn (a, b, c, d)' : 'Try with your own system (a, b, c, d)'}
            </div>
            {[0, 1, 2].map((r) => (
              <div key={r} className="grid grid-cols-[1fr_1fr_1fr_auto_1fr] items-center gap-1.5">
                {[0, 1, 2].map((c) => (
                  <input
                    key={c}
                    type="text"
                    aria-label={`Calc E${r + 1} ${['a', 'b', 'c'][c]}`}
                    value={String(rawMatrix[r][c])}
                    onChange={(e) => updateCell(r, c, e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                ))}
                <span className="text-center text-sm font-bold text-slate-400">=</span>
                <input
                  type="text"
                  aria-label={`Calc E${r + 1} d`}
                  value={String(rawMatrix[r][3])}
                  onChange={(e) => updateCell(r, 3, e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {lang === 'vi' ? 'Dãy phím cần bấm' : 'Key sequence'}
              </span>
              <button
                type="button"
                onClick={() => handleVirtualKey('=')}
                className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-300"
              >
                {lang === 'vi' ? 'Xem kết quả (=)' : 'Show result (=)'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {keySequence.map((k, idx) => (
                <span
                  key={idx}
                  className={`inline-flex min-h-[26px] items-center rounded border px-1.5 py-0.5 font-mono text-xs font-semibold ${
                    isPlaying && idx === keyStepIdx
                      ? 'border-amber-400 bg-amber-100 text-amber-950 dark:bg-amber-900 dark:text-amber-100'
                      : 'border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {k}
                </span>
              ))}
            </div>
          </div>

          {solveRes && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900">
              {solveRes.kind === 'unique' && solveRes.solution ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {lang === 'vi' ? 'Màn hình hiển thị:' : 'Screen displays:'}
                  </span>
                  {(['X', 'Y', 'Z'] as const).map((lbl, idx) => (
                    <span key={lbl} className="font-semibold text-slate-900 dark:text-white">
                      {lbl} = <MathFormula tex={rToTex(solveRes.solution![idx], 'en', false)} display={false} />
                    </span>
                  ))}
                </div>
              ) : solveRes.kind === 'none' ? (
                <div className="font-bold text-rose-700 dark:text-rose-400">
                  No-Solution — {lang === 'vi' ? 'Hệ vô nghiệm.' : 'The system has no solution.'}
                </div>
              ) : (
                <div className="font-bold text-amber-700 dark:text-amber-400">
                  Infinite Sol — {lang === 'vi' ? 'Hệ có vô số nghiệm.' : 'The system has infinitely many solutions.'}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
