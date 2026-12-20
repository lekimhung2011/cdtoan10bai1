import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckSquare,
  HelpCircle,
  MessageCircle,
  Square,
} from 'lucide-react';
import { SGK_ITEMS, UI_STRINGS, type Level, type Plot, type SgkItem } from '../data/lessonData';
import type { Lang } from '../types';
import { extractFirstMatrixFromLatex, type RawMatrix } from '../utils/gaussEngine';
import { AudioListenButton, SpeedSelector, useAudioPlayerState } from './AudioControls';
import { RichText } from './MathText';

interface TextbookTabProps {
  lang: Lang;
  understoodIds: string[];
  onToggleUnderstood: (id: string) => void;
  onAskTutor: (promptText: string) => void;
  onOpenGauss: (matrix: RawMatrix) => void;
}

const KIND_LABELS: Record<'all' | SgkItem['kind'], { vi: string; en: string }> = {
  all: { vi: 'Tất cả', en: 'All' },
  'khoi-dong': { vi: 'Mở đầu', en: 'Opening' },
  hd: { vi: 'HĐ', en: 'Activity' },
  vd: { vi: 'Ví dụ', en: 'Example' },
  lt: { vi: 'Luyện tập', en: 'Practice' },
  vdung: { vi: 'Vận dụng', en: 'Application' },
  bt: { vi: 'Bài tập', en: 'Exercise' },
};

const ALL_PAGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const LEVEL_STYLES: Record<Level, string> = {
  basic: 'text-emerald-700 dark:text-emerald-400',
  standard: 'text-sky-700 dark:text-sky-400',
  advanced: 'text-amber-700 dark:text-amber-400',
};

/**
 * Future-proof SVG Plot renderer for items that include optional `plots` data (§5).
 */
const SimplePlotView: React.FC<{ plot: Plot; lang: Lang }> = ({ plot, lang }) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
      <div className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
        {plot.title[lang]}
      </div>
      <div className="text-[11px] text-slate-500">
        x: [{plot.xRange[0]}, {plot.xRange[1]}] · y: [{plot.yRange[0]}, {plot.yRange[1]}]
      </div>
    </div>
  );
};

export const TextbookTab: React.FC<TextbookTabProps> = ({
  lang,
  understoodIds,
  onToggleUnderstood,
  onAskTutor,
  onOpenGauss,
}) => {
  const [pageFilter, setPageFilter] = useState<'all' | number>('all');
  const [kindFilter, setKindFilter] = useState<'all' | SgkItem['kind']>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | Level>('all');

  const [hintCounts, setHintCounts] = useState<Record<string, number>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const audio = useAudioPlayerState();

  // Teacher note is ONLY shown when URL has ?teacher=1
  const showTeacherNote = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('teacher') === '1';
  }, []);

  const filteredItems = useMemo(() => {
    return SGK_ITEMS.filter((item) => {
      if (pageFilter !== 'all') {
        const start = item.page;
        const end = item.pageEnd ?? item.page;
        if (pageFilter < start || pageFilter > end) return false;
      }
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      return true;
    });
  }, [pageFilter, kindFilter, levelFilter]);

  const progressPct = Math.round((understoodIds.length / SGK_ITEMS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Progress bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {UI_STRINGS.tab3[lang]} ({SGK_ITEMS.length} {lang === 'vi' ? 'mục' : 'items'})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi'
                ? `Tiến độ tự học: đã hiểu ${understoodIds.length}/${SGK_ITEMS.length} mục (${progressPct}%)`
                : `Progress: understood ${understoodIds.length}/${SGK_ITEMS.length} items (${progressPct}%)`}
            </p>
          </div>
          {lang === 'en' && <SpeedSelector rate={audio.rate} onChange={audio.setRate} />}
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-transform duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {/* Page filter */}
        <div className="thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {UI_STRINGS.page[lang]}:
          </span>
          <button
            type="button"
            onClick={() => setPageFilter('all')}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
              pageFilter === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {lang === 'vi' ? 'Tất cả' : 'All'}
          </button>
          {ALL_PAGES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPageFilter(p)}
              className={`min-h-[34px] min-w-[34px] rounded-lg px-2 py-1 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                pageFilter === p
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Kind & Level filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['all', 'khoi-dong', 'hd', 'vd', 'lt', 'vdung', 'bt'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  kindFilter === k
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {KIND_LABELS[k][lang]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['all', 'basic', 'standard', 'advanced'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  levelFilter === lv
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lv === 'all' ? (lang === 'vi' ? 'Mọi mức' : 'All') : UI_STRINGS[`level_${lv}`][lang]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Item Cards */}
      <div className="space-y-4">
        {filteredItems.map((item) => {
          const hintLines = item.hint[lang]
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          const solLines = item.solution[lang]
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);

          const shownHints = hintCounts[item.id] ?? 0;
          const hasMoreHints = shownHints < hintLines.length;
          const solOpen = !!openSolutions[item.id];
          const isUnderstood = understoodIds.includes(item.id);
          const extractedMatrix = extractFirstMatrixFromLatex(item.problem.vi);
          const pageLabel = item.pageEnd
            ? `${UI_STRINGS.page[lang]} ${item.page}–${item.pageEnd}`
            : `${UI_STRINGS.page[lang]} ${item.page}`;

          const probAudioId = `sgk-prob-${item.id}`;
          const solAudioId = `sgk-sol-${item.id}`;

          return (
            <article
              key={item.id}
              className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Clean unboxed metadata + title */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>{pageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[item.kind][lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={LEVEL_STYLES[item.level]}>
                      {UI_STRINGS[`level_${item.level}`][lang]}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {item.name[lang]}
                  </h3>
                </div>

                {/* Understood checkbox */}
                <button
                  type="button"
                  onClick={() => onToggleUnderstood(item.id)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isUnderstood
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isUnderstood ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                  <span>{lang === 'vi' ? 'Đã hiểu' : 'Understood'}</span>
                </button>
              </div>

              {/* Problem */}
              <div
                className={`rounded-lg bg-slate-50/70 p-3.5 text-[15px] text-slate-900 dark:bg-slate-800/40 dark:text-slate-100 ${
                  lang === 'en' && audio.activeId === probAudioId ? 'ring-1 ring-sky-300' : ''
                }`}
              >
                <RichText text={item.problem[lang]} />
              </div>

              {/* Optional plots */}
              {item.plots && item.plots.length > 0 && (
                <div className="space-y-2">
                  {item.plots.map((pl, pIdx) => (
                    <SimplePlotView key={pIdx} plot={pl} lang={lang} />
                  ))}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setHintCounts((prev) => ({
                      ...prev,
                      [item.id]: Math.min((prev[item.id] ?? 0) + 1, hintLines.length),
                    }))
                  }
                  disabled={!hasMoreHints}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>
                    {shownHints === 0
                      ? UI_STRINGS.hint[lang]
                      : hasMoreHints
                        ? `${UI_STRINGS.nextHint[lang]} (${shownHints}/${hintLines.length})`
                        : `${UI_STRINGS.hint[lang]} (${hintLines.length}/${hintLines.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenSolutions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {solOpen
                      ? lang === 'vi'
                        ? 'Ẩn lời giải'
                        : 'Hide solution'
                      : UI_STRINGS.solution[lang]}
                  </span>
                </button>

                {extractedMatrix && (
                  <button
                    type="button"
                    onClick={() => onOpenGauss(extractedMatrix)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Calculator className="h-4 w-4" />
                    <span>{lang === 'vi' ? 'Thử trên máy Gauss' : 'Open in Gauss solver'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onAskTutor(
                      lang === 'vi'
                        ? `Giúp mình giải bài "${item.name.vi}":\n${item.problem.vi}`
                        : `Please help me solve "${item.name.en}":\n${item.problem.en}`
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{lang === 'vi' ? 'Hỏi gia sư' : 'Ask tutor'}</span>
                </button>

                {lang === 'en' && (
                  <>
                    <AudioListenButton
                      id={probAudioId}
                      activeId={audio.activeId}
                      setActiveId={audio.setActiveId}
                      text={item.problem.en}
                      labelKey="listenProblem"
                      rate={audio.rate}
                      onActiveChunkChange={audio.setActiveChunk}
                      compact
                    />
                    <AudioListenButton
                      id={solAudioId}
                      activeId={audio.activeId}
                      setActiveId={audio.setActiveId}
                      text={item.solution.en}
                      labelKey="listenSolution"
                      rate={audio.rate}
                      onActiveChunkChange={audio.setActiveChunk}
                      compact
                    />
                  </>
                )}
              </div>

              {/* Progressive Hints */}
              {shownHints > 0 && (
                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-100">
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    {UI_STRINGS.hint[lang]}
                  </div>
                  {hintLines.slice(0, shownHints).map((line, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <RichText text={line} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Full Solution */}
              {solOpen && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-slate-900 dark:border-emerald-900 dark:bg-emerald-950/25 dark:text-slate-100">
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {UI_STRINGS.solution[lang]}
                  </div>
                  <div className="space-y-2.5">
                    {solLines.map((line, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg px-2 py-1 transition-colors ${
                          lang === 'en' &&
                          audio.activeId === solAudioId &&
                          audio.activeChunk === idx
                            ? 'bg-emerald-100 dark:bg-emerald-900/50'
                            : ''
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <RichText text={line} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Teacher Note (ONLY visible with ?teacher=1) */}
              {showTeacherNote && item.teacherNote && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-xs text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                  <span className="font-bold">Ghi chú giáo viên: </span>
                  {item.teacherNote}
                </div>
              )}
            </article>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            {lang === 'vi'
              ? 'Không có mục nào khớp bộ lọc hiện tại.'
              : 'No items match the current filters.'}
          </div>
        )}
      </div>
    </div>
  );
};
