import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Printer, Volume2, X } from 'lucide-react';
import { FORMULA_SHEET, UI_STRINGS } from '../data/lessonData';
import type { Lang } from '../types';
import { isTtsSupported, speakText } from '../utils/speech';
import { MathFormula, RichText } from './MathText';

interface FormulaSheetContentProps {
  lang: Lang;
  collapsible?: boolean;
}

function copyAllLatex(lang: Lang): string {
  return FORMULA_SHEET.map((g) => {
    const header = `% ${g.group[lang]}`;
    const rows = g.rows.map((row) => `% ${row.name[lang]}\n${row.tex[lang]}`);
    return [header, ...rows].join('\n');
  }).join('\n\n');
}

export const FormulaSheetContent: React.FC<FormulaSheetContentProps> = ({
  lang,
  collapsible = false,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>(() => {
    const map: Record<number, boolean> = {};
    FORMULA_SHEET.forEach((_, idx) => {
      map[idx] = collapsible ? idx < 2 : true;
    });
    return map;
  });
  const [copiedIdx, setCopiedIdx] = useState<string | null>(null);

  const toggleGroup = (idx: number) => {
    setOpenGroups((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(key);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // ignore clipboard errors in restricted iframes
    }
  };

  return (
    <div className="space-y-3">
      {FORMULA_SHEET.map((group, gIdx) => {
        const isOpen = collapsible ? !!openGroups[gIdx] : true;
        return (
          <div
            key={gIdx}
            className="formula-print-card rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            {collapsible ? (
              <button
                type="button"
                onClick={() => toggleGroup(gIdx)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left font-semibold text-slate-900 hover:bg-slate-50 dark:text-white dark:hover:bg-slate-800/60"
              >
                <span className="text-sm">{group.group[lang]}</span>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                )}
              </button>
            ) : (
              <div className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                {group.group[lang]}
              </div>
            )}

            {isOpen && (
              <div className="divide-y divide-slate-100 px-4 pb-2 dark:divide-slate-800">
                {group.rows.map((row, rIdx) => {
                  const tex = row.tex[lang];
                  const isBlock = tex.includes('\\begin{array}') || tex.length > 42;
                  const rowKey = `${gIdx}-${rIdx}`;
                  return (
                    <div key={rIdx} className="py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          <RichText text={row.name[lang]} paragraphClassName="inline" />
                        </div>
                        <div className="no-print flex shrink-0 items-center gap-1">
                          {lang === 'en' && isTtsSupported() && (
                            <button
                              type="button"
                              onClick={() => speakText(row.name.en, 0.95)}
                              aria-label={`Read formula name: ${row.name.en}`}
                              className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(rowKey, tex)}
                            aria-label={lang === 'vi' ? 'Sao chép LaTeX' : 'Copy LaTeX'}
                            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            {copiedIdx === rowKey ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-slate-900 dark:bg-slate-800/70 dark:text-slate-100">
                        {isBlock ? (
                          <MathFormula tex={tex} display={true} />
                        ) : (
                          <MathFormula tex={tex} display={false} />
                        )}
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        <RichText text={row.note[lang]} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface FormulaDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export const FormulaDrawer: React.FC<FormulaDrawerProps> = ({ open, onClose, lang }) => {
  const [copiedAll, setCopiedAll] = useState(false);

  if (!open) return null;

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(copyAllLatex(lang));
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={UI_STRINGS.formulaSheet[lang]}
    >
      <div className="formula-print-area flex h-full w-full max-w-xl flex-col bg-[#F8FAFC] shadow-2xl dark:bg-[#0F172A]">
        <div className="no-print flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {UI_STRINGS.formulaSheet[lang]}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copiedAll ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{lang === 'vi' ? 'Sao chép LaTeX' : 'Copy LaTeX'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === 'vi' ? 'In / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="hidden print:block mb-3">
          <h1 className="text-lg font-bold text-black">{UI_STRINGS.formulaSheet[lang]}</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <FormulaSheetContent lang={lang} collapsible={false} />
        </div>
      </div>
    </div>
  );
};
