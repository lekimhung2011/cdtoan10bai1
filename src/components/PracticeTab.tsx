import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Shuffle, XCircle } from 'lucide-react';
import { QUIZ, UI_STRINGS, type Lv } from '../data/lessonData';
import type { Lang } from '../types';
import { AudioListenButton, SpeedSelector, useAudioPlayerState } from './AudioControls';
import { RichText } from './MathText';

interface PracticeTabProps {
  lang: Lang;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function tfScoreFromCorrectCount(count: number): number {
  if (count === 1) return 0.1;
  if (count === 2) return 0.25;
  if (count === 3) return 0.5;
  if (count === 4) return 1.0;
  return 0;
}

function normalizeShortAnswerValue(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[\u2212\u2013\u2014]/g, '-');
  if (!s) return null;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return null;
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
    return a / b;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function checkShortAnswer(input: string, answer: string, acceptedAnswers: string[]): boolean {
  const trimmed = input
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[\u2212\u2013\u2014]/g, '-');
  if (!trimmed) return false;
  if (acceptedAnswers.some((acc) => acc.trim().replace(/,/g, '.') === trimmed)) {
    return true;
  }
  const userNum = normalizeShortAnswerValue(input);
  const expectedNum = normalizeShortAnswerValue(answer);
  if (userNum !== null && expectedNum !== null) {
    return Math.abs(userNum - expectedNum) <= 0.01;
  }
  return false;
}

function lvLabel(lv: Lv, lang: Lang): string {
  return UI_STRINGS[`lv_${lv}`][lang];
}

export const PracticeTab: React.FC<PracticeTabProps> = ({ lang }) => {
  const [instantMode, setInstantMode] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [mcqSelected, setMcqSelected] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  const [tfSelected, setTfSelected] = useState<Record<string, boolean>>({});
  const [tfSubmitted, setTfSubmitted] = useState(false);

  const [saInputs, setSaInputs] = useState<Record<string, string>>({});
  const [saChecked, setSaChecked] = useState<Record<string, boolean>>({});

  const audio = useAudioPlayerState();

  // Optional deterministic shuffle of MCQ options while mapping correctIndex accurately
  const mcqDisplayItems = useMemo(() => {
    return QUIZ.multipleChoice.map((q, qIdx) => {
      const order = [0, 1, 2, 3];
      if (shuffleSeed > 0) {
        // Simple deterministic Fisher-Yates using shuffleSeed + qIdx
        let seed = shuffleSeed * 31 + qIdx * 17 + 7;
        for (let i = order.length - 1; i > 0; i--) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          const j = seed % (i + 1);
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      return {
        ...q,
        shuffledOptions: order.map((origIdx) => ({
          origIdx,
          text: q.options[origIdx],
        })),
        mappedCorrectIdx: order.indexOf(q.correctIndex),
      };
    });
  }, [shuffleSeed]);

  // Scores
  const part1Max = QUIZ.multipleChoice.length * 0.25; // 1.5
  const part1Score = useMemo(() => {
    let score = 0;
    for (const q of mcqDisplayItems) {
      const chosen = mcqSelected[q.id];
      const graded = mcqSubmitted || (instantMode && chosen !== undefined);
      if (graded && chosen === q.mappedCorrectIdx) {
        score += 0.25;
      }
    }
    return score;
  }, [mcqDisplayItems, mcqSelected, mcqSubmitted, instantMode]);

  const part2Max = QUIZ.trueFalse.length * 1.0; // 2.0
  const part2Details = useMemo(() => {
    return QUIZ.trueFalse.map((q) => {
      let correctCount = 0;
      q.statements.forEach((st, idx) => {
        const key = `${q.id}-${idx}`;
        if (tfSelected[key] === st.isTrue) correctCount++;
      });
      const pts = tfSubmitted ? tfScoreFromCorrectCount(correctCount) : 0;
      return { id: q.id, correctCount, pts };
    });
  }, [tfSelected, tfSubmitted]);
  const part2Score = part2Details.reduce((acc, d) => acc + d.pts, 0);

  const part3Max = QUIZ.shortAnswer.length * 0.5; // 2.0
  const part3Score = useMemo(() => {
    let score = 0;
    for (const q of QUIZ.shortAnswer) {
      if (saChecked[q.id] && checkShortAnswer(saInputs[q.id] ?? '', q.answer, q.acceptedAnswers)) {
        score += 0.5;
      }
    }
    return score;
  }, [saInputs, saChecked]);

  const totalRaw = part1Score + part2Score + part3Score;
  const totalMax = part1Max + part2Max + part3Max; // 5.5
  const scoreOutOf10 = totalMax > 0 ? (totalRaw / totalMax) * 10 : 0;

  const fmtScore = (val: number) => {
    const s = Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '');
    return lang === 'vi' ? s.replace('.', ',') : s;
  };

  const resetAll = () => {
    setMcqSelected({});
    setMcqSubmitted(false);
    setTfSelected({});
    setTfSubmitted(false);
    setSaInputs({});
    setSaChecked({});
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {lang === 'vi'
            ? '3 phần cố định theo cấu trúc đề mới (quy về thang điểm 10)'
            : '3 fixed exam-style parts (normalized to a 10-point scale)'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lang === 'en' && <SpeedSelector rate={audio.rate} onChange={audio.setRate} />}
          <button
            type="button"
            onClick={() => {
              setShuffleSeed((s) => s + 1);
              setMcqSelected({});
              setMcqSubmitted(false);
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>{lang === 'vi' ? 'Xáo đáp án' : 'Shuffle options'}</span>
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{lang === 'vi' ? 'Làm lại toàn bộ' : 'Reset all'}</span>
          </button>
        </div>
      </div>

      {/* PART I: Multiple Choice */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {UI_STRINGS.part1[lang]}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi'
                ? '6 câu · 0,25 điểm/câu (tối đa 1,5 điểm)'
                : '6 questions · 0.25 pts each (max 1.5 pts)'}
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={instantMode}
              onChange={(e) => setInstantMode(e.target.checked)}
              className="h-4 w-4 accent-sky-600"
            />
            <span>{lang === 'vi' ? 'Báo ngay khi chọn' : 'Instant feedback'}</span>
          </label>
        </div>

        <div className="space-y-5">
          {mcqDisplayItems.map((q, qIdx) => {
            const chosen = mcqSelected[q.id];
            const showFeedback = mcqSubmitted || (instantMode && chosen !== undefined);
            return (
              <div
                key={q.id}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Question ${qIdx + 1}`} · {lvLabel(q.lv, lang)}
                  </span>
                  {lang === 'en' && (
                    <AudioListenButton
                      id={`mcq-q-${q.id}`}
                      activeId={audio.activeId}
                      setActiveId={audio.setActiveId}
                      text={q.question.en}
                      labelKey="listen"
                      rate={audio.rate}
                      compact
                    />
                  )}
                </div>
                <div className="text-[15px] font-medium text-slate-900 dark:text-white">
                  <RichText text={q.question[lang]} />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.shuffledOptions.map((opt, idx) => {
                    const isSelected = chosen === idx;
                    const isCorrect = idx === q.mappedCorrectIdx;
                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
                    if (showFeedback) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-400 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100';
                      } else if (isSelected && !isCorrect) {
                        cls =
                          'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100';
                      }
                    } else if (isSelected) {
                      cls =
                        'border-sky-500 bg-sky-50 text-sky-950 ring-1 ring-sky-300 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-100';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (mcqSubmitted) return;
                          setMcqSelected((prev) => ({ ...prev, [q.id]: idx }));
                        }}
                        className={`flex min-h-[46px] items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${cls}`}
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {OPTION_LETTERS[idx]}
                        </span>
                        <div className="min-w-0 flex-1">
                          <RichText text={opt.text[lang]} />
                        </div>
                        {showFeedback && isCorrect && (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {showFeedback && isSelected && !isCorrect && (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {showFeedback && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <span className="font-bold">
                      {chosen === q.mappedCorrectIdx
                        ? `✓ ${UI_STRINGS.correct[lang]} `
                        : `✗ ${UI_STRINGS.wrong[lang]} `}
                    </span>
                    <RichText text={q.explanation[lang]} paragraphClassName="inline" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setMcqSubmitted(true)}
            className="min-h-[42px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            {UI_STRINGS.submit[lang]} ({lang === 'vi' ? 'Phần I' : 'Part I'})
          </button>
          <button
            type="button"
            onClick={() => {
              setMcqSelected({});
              setMcqSubmitted(false);
            }}
            className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {UI_STRINGS.retry[lang]}
          </button>
          {mcqSubmitted && (
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {fmtScore(part1Score)} / {fmtScore(part1Max)} {lang === 'vi' ? 'điểm' : 'pts'}
            </span>
          )}
        </div>
      </section>

      {/* PART II: True / False */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {UI_STRINGS.part2[lang]}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? 'Mỗi câu lớn: đúng 1 ý → 0,1; đúng 2 ý → 0,25; đúng 3 ý → 0,5; đúng 4 ý → 1,0 điểm.'
              : 'Each set: 1 right → 0.1; 2 right → 0.25; 3 right → 0.5; 4 right → 1.0 pt.'}
          </p>
        </div>

        <div className="space-y-5">
          {QUIZ.trueFalse.map((q, qIdx) => {
            const detail = part2Details[qIdx];
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Set ${qIdx + 1}`} · {lvLabel(q.lv, lang)}
                  </span>
                  {tfSubmitted && (
                    <span className="text-xs font-bold text-sky-700 dark:text-sky-400">
                      {lang === 'vi'
                        ? `Bạn đúng ${detail.correctCount}/4 ý → ${fmtScore(detail.pts)} điểm`
                        : `${detail.correctCount}/4 correct → ${fmtScore(detail.pts)} pts`}
                    </span>
                  )}
                </div>

                <div className="text-[15px] text-slate-900 dark:text-white">
                  <RichText text={q.stem[lang]} />
                </div>

                <div className="space-y-2">
                  {q.statements.map((st, sIdx) => {
                    const key = `${q.id}-${sIdx}`;
                    const picked = tfSelected[key];
                    const isRight = picked === st.isTrue;
                    return (
                      <div
                        key={key}
                        className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div className="text-sm text-slate-800 dark:text-slate-100">
                            <span className="mr-1.5 font-bold text-slate-500">
                              {['a)', 'b)', 'c)', 'd)'][sIdx]}
                            </span>
                            <RichText text={st.text[lang]} paragraphClassName="inline" />
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (tfSubmitted) return;
                                setTfSelected((prev) => ({ ...prev, [key]: true }));
                              }}
                              className={`min-h-[38px] min-w-[68px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                                picked === true
                                  ? 'border-sky-600 bg-sky-600 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {UI_STRINGS.true_[lang]}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (tfSubmitted) return;
                                setTfSelected((prev) => ({ ...prev, [key]: false }));
                              }}
                              className={`min-h-[38px] min-w-[68px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                                picked === false
                                  ? 'border-sky-600 bg-sky-600 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {UI_STRINGS.false_[lang]}
                            </button>
                          </div>
                        </div>

                        {tfSubmitted && (
                          <div
                            className={`rounded-md px-2.5 py-2 text-xs ${
                              isRight
                                ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : 'bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                            }`}
                          >
                            <span className="font-bold">
                              {isRight ? '✓' : '✗'}{' '}
                              {lang === 'vi'
                                ? `Đáp án đúng: ${st.isTrue ? 'Đúng' : 'Sai'}. `
                                : `Answer: ${st.isTrue ? 'True' : 'False'}. `}
                            </span>
                            <RichText text={st.explanation[lang]} paragraphClassName="inline" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setTfSubmitted(true)}
            className="min-h-[42px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            {UI_STRINGS.submit[lang]} ({lang === 'vi' ? 'Phần II' : 'Part II'})
          </button>
          <button
            type="button"
            onClick={() => {
              setTfSelected({});
              setTfSubmitted(false);
            }}
            className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {UI_STRINGS.retry[lang]}
          </button>
          {tfSubmitted && (
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {fmtScore(part2Score)} / {fmtScore(part2Max)} {lang === 'vi' ? 'điểm' : 'pts'}
            </span>
          )}
        </div>
      </section>

      {/* PART III: Short Answer */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {UI_STRINGS.part3[lang]}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? '4 câu · 0,5 điểm/câu (hỗ trợ số thập phân dấu phẩy/chấm và phân số a/b)'
              : '4 questions · 0.5 pts each (accepts decimals and fractions a/b)'}
          </p>
        </div>

        <div className="space-y-4">
          {QUIZ.shortAnswer.map((q, qIdx) => {
            const val = saInputs[q.id] ?? '';
            const checked = !!saChecked[q.id];
            const isCorrect = checked && checkShortAnswer(val, q.answer, q.acceptedAnswers);

            return (
              <div
                key={q.id}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'vi' ? `Câu ${qIdx + 1}` : `Question ${qIdx + 1}`} · {lvLabel(q.lv, lang)}
                </div>
                <div className="text-[15px] text-slate-900 dark:text-white">
                  <RichText text={q.question[lang]} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => {
                      setSaInputs((prev) => ({ ...prev, [q.id]: e.target.value }));
                      if (checked) setSaChecked((prev) => ({ ...prev, [q.id]: false }));
                    }}
                    placeholder={UI_STRINGS.yourAnswer[lang]}
                    className="min-h-[42px] w-40 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setSaChecked((prev) => ({ ...prev, [q.id]: true }))}
                    className="min-h-[42px] rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    {lang === 'vi' ? 'Kiểm tra' : 'Check'}
                  </button>
                  {checked && (
                    <button
                      type="button"
                      onClick={() => {
                        setSaInputs((prev) => ({ ...prev, [q.id]: '' }));
                        setSaChecked((prev) => ({ ...prev, [q.id]: false }));
                      }}
                      className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {UI_STRINGS.retry[lang]}
                    </button>
                  )}
                </div>

                {checked && (
                  <div
                    className={`space-y-1 rounded-lg border p-3 text-xs ${
                      isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                        : 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100'
                    }`}
                  >
                    <div className="font-bold">
                      {isCorrect
                        ? `✓ ${UI_STRINGS.correct[lang]}`
                        : `✗ ${UI_STRINGS.wrong[lang]} — ${lang === 'vi' ? 'Đáp án đúng:' : 'Correct answer:'} ${q.answer}`}
                    </div>
                    <RichText text={q.explanation[lang]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Score Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'vi' ? 'Tổng kết điểm luyện tập' : 'Practice Score Summary'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {lang === 'vi' ? 'Phần I:' : 'Part I:'} {fmtScore(part1Score)}/{fmtScore(part1Max)} ·{' '}
              {lang === 'vi' ? 'Phần II:' : 'Part II:'} {fmtScore(part2Score)}/{fmtScore(part2Max)} ·{' '}
              {lang === 'vi' ? 'Phần III:' : 'Part III:'} {fmtScore(part3Score)}/{fmtScore(part3Max)}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {lang === 'vi' ? 'Thang điểm 10' : 'Out of 10'}
              </div>
              <div className="text-2xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
                {fmtScore(scoreOutOf10)} / 10
              </div>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="min-h-[42px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              {lang === 'vi' ? 'Làm lại toàn bộ' : 'Try again all'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
