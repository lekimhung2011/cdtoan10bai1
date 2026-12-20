import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { LESSON_META, THEORY_SECTIONS, UI_STRINGS } from '../data/lessonData';
import type { Lang } from '../types';
import type { RawMatrix } from '../utils/gaussEngine';
import { AudioListenButton, SpeedSelector, useAudioPlayerState } from './AudioControls';
import { FormulaSheetContent } from './FormulaDrawer';
import { RichText } from './MathText';
import { CalcCanvas } from './canvases/CalcCanvas';
import { CheckCanvas } from './canvases/CheckCanvas';
import { GaussCanvas } from './canvases/GaussCanvas';
import { ModelCanvas } from './canvases/ModelCanvas';

interface TheoryTabProps {
  lang: Lang;
  gaussMatrixRequest?: { matrix: RawMatrix; version: number } | null;
}

export const TheoryTab: React.FC<TheoryTabProps> = ({ lang, gaussMatrixRequest }) => {
  const [introOpen, setIntroOpen] = useState(true);
  const [formulasOpen, setFormulasOpen] = useState(false);
  const [localGaussReq, setLocalGaussReq] = useState<{ matrix: RawMatrix; version: number } | null>(
    null
  );
  const gaussSectionRef = useRef<HTMLElement | null>(null);
  const audio = useAudioPlayerState();

  useEffect(() => {
    if (gaussMatrixRequest) {
      setLocalGaussReq(gaussMatrixRequest);
      setTimeout(() => {
        gaussSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [gaussMatrixRequest]);

  const handleSendToGauss = (matrix: RawMatrix) => {
    setLocalGaussReq({ matrix, version: Date.now() });
    setTimeout(() => {
      gaussSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <div className="space-y-6">
      {/* Collapsible Chapter Introduction */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setIntroOpen((v) => !v)}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              {LESSON_META.chapter[lang]} · {UI_STRINGS.page[lang]} {LESSON_META.pageRange[0]}–{LESSON_META.pageRange[1]}
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {LESSON_META.title[lang]}
            </h2>
          </div>
          {introOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-slate-500" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-slate-500" />
          )}
        </button>

        {introOpen && (
          <div className="space-y-4 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">{LESSON_META.book[lang]}</p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {lang === 'vi' ? 'Thuật ngữ chính' : 'Key terms'}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {LESSON_META.terms.map((t, i) => (
                    <li key={i}>{t[lang]}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {lang === 'vi' ? 'Kiến thức – Kĩ năng' : 'Learning goals'}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {LESSON_META.skills.map((s, i) => (
                    <li key={i}>{s[lang]}</li>
                  ))}
                </ul>
              </div>
            </div>

            {lang === 'en' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Audio speed:
                </span>
                <SpeedSelector rate={audio.rate} onChange={audio.setRate} />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Compact Key Formulas Accordion */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setFormulasOpen((v) => !v)}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 px-5 py-3 text-left"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {UI_STRINGS.formulaSheet[lang]} ({lang === 'vi' ? 'tóm tắt nhanh' : 'quick summary'})
          </span>
          {formulasOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
          )}
        </button>
        {formulasOpen && (
          <div className="border-t border-slate-100 p-4 dark:border-slate-800">
            <FormulaSheetContent lang={lang} collapsible={true} />
          </div>
        )}
      </section>

      {/* 4 Theory Sections */}
      {THEORY_SECTIONS.map((sec) => {
        const isGauss = sec.canvas === 'gauss';
        const sectionSpeechText = [sec.title.en, sec.simple.en, ...sec.theory.map((t) => t.en)].join('\n');
        const activeBlockId = `theory-${sec.id}`;

        return (
          <article
            key={sec.id}
            id={sec.id}
            ref={isGauss ? gaussSectionRef : undefined}
            className="scroll-mt-24 space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            {/* 1. Title + Page */}
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {UI_STRINGS.page[lang]} {sec.pages}
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                  {sec.title[lang]}
                </h2>
              </div>
              {lang === 'en' && (
                <AudioListenButton
                  id={activeBlockId}
                  activeId={audio.activeId}
                  setActiveId={audio.setActiveId}
                  text={sectionSpeechText}
                  labelKey="listen"
                  rate={audio.rate}
                  onActiveChunkChange={audio.setActiveChunk}
                  compact
                />
              )}
            </div>

            {/* 2. Quick idea (soft blue) */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-sky-950 dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-100">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                <Lightbulb className="h-4 w-4 shrink-0" />
                <span>{UI_STRINGS.simple[lang]}</span>
              </div>
              <div className="text-sm">
                <RichText text={sec.simple[lang]} />
              </div>
            </div>

            {/* 3. Theory items */}
            <div className="space-y-3 text-[15px] text-slate-800 dark:text-slate-200">
              {sec.theory.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg px-2 py-1 transition-colors ${
                    lang === 'en' &&
                    audio.activeId === activeBlockId &&
                    audio.activeChunk === idx + 2
                      ? 'bg-sky-100/70 dark:bg-sky-900/40'
                      : ''
                  }`}
                >
                  <RichText text={item[lang]} />
                </div>
              ))}
            </div>

            {/* 4. Watch out / Pitfalls (amber) */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/35 dark:text-amber-100">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{UI_STRINGS.pitfall[lang]}</span>
              </div>
              <ul className="space-y-1.5 text-sm">
                {sec.pitfall[lang]
                  .split('\n')
                  .filter((l) => l.trim())
                  .map((line, lIdx) => (
                    <li key={lIdx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <RichText text={line} />
                      </div>
                    </li>
                  ))}
              </ul>
            </div>

            {/* 5. Interactive Canvas */}
            <div className="pt-1">
              {sec.canvas === 'check' && <CheckCanvas lang={lang} />}
              {sec.canvas === 'gauss' && (
                <GaussCanvas
                  lang={lang}
                  externalMatrix={localGaussReq?.matrix}
                  externalVersion={localGaussReq?.version}
                />
              )}
              {sec.canvas === 'calc' && <CalcCanvas lang={lang} />}
              {sec.canvas === 'model' && (
                <ModelCanvas lang={lang} onSendToGauss={handleSendToGauss} />
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
