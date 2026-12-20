import React, { useState } from 'react';
import { ArrowRight, ChevronRight, RotateCcw } from 'lucide-react';
import { MODEL_STEPS } from '../../data/lessonData';
import type { Lang } from '../../types';
import { MODEL_MATRICES, type RawMatrix } from '../../utils/gaussEngine';
import { MathFormula, RichText } from '../MathText';

interface ModelCanvasProps {
  lang: Lang;
  onSendToGauss: (matrix: RawMatrix) => void;
}

export const ModelCanvas: React.FC<ModelCanvasProps> = ({ lang, onSendToGauss }) => {
  const [selectedId, setSelectedId] = useState<string>(MODEL_STEPS[0].id);
  const [revealed, setRevealed] = useState<number>(1);

  const model = MODEL_STEPS.find((m) => m.id === selectedId) ?? MODEL_STEPS[0];
  const allRevealed = revealed >= model.steps.length;

  const assembledSystemTex =
    '\\left\\{\\begin{array}{l} ' +
    model.steps.map((s) => s.tex[lang]).join(' \\\\ ') +
    ' \\end{array}\\right.';

  const switchModel = (id: string) => {
    setSelectedId(id);
    setRevealed(1);
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            {lang === 'vi'
              ? 'Thực hành: Dịch từng câu đề bài thành phương trình'
              : 'Interactive: Translate each sentence into an equation'}
          </h4>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {lang === 'vi'
              ? 'Chọn bài toán, bấm “Bước kế tiếp” để thấy từng câu tương ứng với một phương trình trong hệ.'
              : 'Choose a problem and press “Next step” to pair each sentence with its equation.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRevealed(1)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5">
        {MODEL_STEPS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => switchModel(m.id)}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedId === m.id
                ? 'bg-sky-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {m.title[lang]}
          </button>
        ))}
      </div>

      {/* Unknowns definition */}
      <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-sm text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
        <span className="font-bold">{lang === 'vi' ? 'Đặt ẩn: ' : 'Unknowns: '}</span>
        <RichText text={model.unknowns[lang]} paragraphClassName="inline" />
      </div>

      {/* Step list */}
      <div className="space-y-2.5">
        {model.steps.map((step, idx) => {
          const active = idx < revealed;
          const isCurrent = idx === revealed - 1;
          return (
            <div
              key={idx}
              className={`grid grid-cols-1 gap-2 rounded-xl border p-3.5 transition-colors md:grid-cols-[1.2fr_auto_1fr] md:items-center ${
                isCurrent
                  ? 'border-sky-400 bg-white ring-1 ring-sky-200 dark:border-sky-500 dark:bg-slate-900 dark:ring-sky-900'
                  : active
                    ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                    : 'border-dashed border-slate-200 bg-slate-100/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
              }`}
            >
              <div className="text-sm text-slate-800 dark:text-slate-100">
                <span className="mr-1.5 font-bold text-sky-700 dark:text-sky-400">
                  ({idx + 1})
                </span>
                {step.say[lang]}
              </div>
              <div className="hidden text-slate-400 md:block">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-center dark:bg-slate-800/70">
                {active ? (
                  <MathFormula tex={step.tex[lang]} display={true} />
                ) : (
                  <span className="text-xs text-slate-400">?</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action button */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRevealed((r) => Math.min(r + 1, model.steps.length))}
          disabled={allRevealed}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          <ChevronRight className="h-4 w-4" />
          <span>{lang === 'vi' ? 'Bước kế tiếp' : 'Next step'}</span>
        </button>

        {MODEL_MATRICES[model.id] && (
          <button
            type="button"
            onClick={() => onSendToGauss(MODEL_MATRICES[model.id])}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-4 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-800 dark:text-sky-200"
          >
            <ArrowRight className="h-4 w-4" />
            <span>{lang === 'vi' ? 'Giải bằng Gauss' : 'Solve with Gaussian elimination'}</span>
          </button>
        )}
      </div>

      {/* Assembled System & Result */}
      {allRevealed && (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-slate-900">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {lang === 'vi' ? 'Hệ phương trình thu được' : 'Resulting system of equations'}
          </div>
          <MathFormula tex={assembledSystemTex} display={true} />
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-100">
            <RichText text={model.result[lang]} />
          </div>
        </div>
      )}
    </div>
  );
};
