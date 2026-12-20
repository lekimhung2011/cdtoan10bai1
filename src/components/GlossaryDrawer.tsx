import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Mic, MicOff, Search, Square, Volume2, X } from 'lucide-react';
import { FORMULA_READING, GLOSSARY, UI_STRINGS, type GlossaryEntry } from '../data/lessonData';
import type { Lang } from '../types';
import {
  isRecognitionSupported,
  isTtsSupported,
  speakText,
  startPronunciationCheck,
  stopSpeaking,
  type PronunciationCheckResult,
} from '../utils/speech';
import { MathFormula } from './MathText';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

const CAT_LABELS: Record<'all' | GlossaryEntry['cat'], { vi: string; en: string }> = {
  all: { vi: 'Tất cả', en: 'All' },
  core: { vi: 'Khái niệm', en: 'Core' },
  gauss: { vi: 'Phương pháp Gauss', en: 'Gaussian' },
  result: { vi: 'Kết luận nghiệm', en: 'Solutions' },
  calc: { vi: 'Máy tính cầm tay', en: 'Calculator' },
  model: { vi: 'Bài toán thực tế', en: 'Word problems' },
};

const QUICK_PHRASES = [
  { en: 'Write down the system of equations.', vi: 'Viết hệ phương trình.' },
  { en: 'Eliminate x from the second equation.', vi: 'Khử x ở phương trình thứ hai.' },
  { en: 'Multiply both sides by negative two and add.', vi: 'Nhân hai vế với −2 rồi cộng.' },
  { en: 'Back-substitute to find y and x.', vi: 'Thế ngược để tìm y và x.' },
  { en: 'The system has a unique solution.', vi: 'Hệ có nghiệm duy nhất.' },
  { en: 'The system has no solution.', vi: 'Hệ vô nghiệm.' },
  { en: 'The system has infinitely many solutions.', vi: 'Hệ có vô số nghiệm.' },
  { en: 'Check the answer with a calculator.', vi: 'Kiểm tra kết quả bằng máy tính cầm tay.' },
  { en: 'Hence, the solution is the ordered triple x, y, z.', vi: 'Vậy nghiệm là bộ ba (x; y; z).' },
];

function stripDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'all' | GlossaryEntry['cat']>('all');
  const [rate, setRate] = useState<0.8 | 1.0>(1.0);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [checkResults, setCheckResults] = useState<Record<string, PronunciationCheckResult>>({});
  const [checkErrors, setCheckErrors] = useState<Record<string, string>>({});
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});
  const [ipaFontOk, setIpaFontOk] = useState(true);

  const recSupported = isRecognitionSupported();
  const ttsSupported = isTtsSupported();

  // Verify Noto Sans IPA glyph support on mount (§8.1)
  useEffect(() => {
    let mounted = true;
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts
        .load('16px "Noto Sans"', 'ˈfʌŋkʃən')
        .then(() => {
          if (!mounted) return;
          const ok = document.fonts.check('16px "Noto Sans"', 'ˈfʌŋkʃən');
          setIpaFontOk(ok);
        })
        .catch(() => {
          if (mounted) setIpaFontOk(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeakingKey(null);
      setRecordingKey(null);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = stripDiacritics(query.trim());
    return GLOSSARY.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false;
      if (!q) return true;
      return (
        stripDiacritics(item.term).includes(q) ||
        stripDiacritics(item.vi).includes(q) ||
        stripDiacritics(item.viRead).includes(q)
      );
    });
  }, [query, cat]);

  if (!open) return null;

  const handleListen = (key: string, text: string) => {
    if (!ttsSupported) return;
    if (speakingKey === key) {
      stopSpeaking();
      setSpeakingKey(null);
      return;
    }
    setSpeakingKey(key);
    speakText(text, rate, () => setSpeakingKey(null));
  };

  const handleCheck = (key: string, expected: string) => {
    if (!recSupported) return;
    if (recordingKey === key) {
      setRecordingKey(null);
      return;
    }
    setCheckErrors((prev) => ({ ...prev, [key]: '' }));
    setRecordingKey(key);
    startPronunciationCheck(expected, {
      onResult: (res) => {
        setCheckResults((prev) => ({ ...prev, [key]: res }));
      },
      onError: (code) => {
        const msg =
          code === 'permission-denied'
            ? 'Microphone access was denied. Please allow mic access in your browser.'
            : code === 'no-speech'
              ? 'No speech detected. Please speak clearly and try again.'
              : 'Could not recognize speech. Please try again.';
        setCheckErrors((prev) => ({ ...prev, [key]: msg }));
      },
      onEnd: () => {
        setRecordingKey(null);
      },
    });
  };

  const renderCheckFeedback = (key: string) => {
    const err = checkErrors[key];
    const res = checkResults[key];
    if (err) {
      return (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          {err}
        </p>
      );
    }
    if (!res) return null;
    return (
      <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/80">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span
            className={
              res.score >= 80
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-amber-700 dark:text-amber-300'
            }
          >
            {res.score}% {res.score >= 80 ? '— Great!' : '— Try again'}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {res.words.map((w, idx) => (
            <span
              key={idx}
              className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                w.matched
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
              }`}
            >
              {w.word}
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
          Bạn đã nói: “{res.transcript || '…'}”
        </p>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Glossary"
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-[#F8FAFC] shadow-2xl dark:bg-[#0F172A]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Glossary &amp; Pronunciation
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filtered.length} terms · Vertical card list
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setRate(0.8)}
                className={`rounded-md px-2 py-1 text-xs font-semibold ${
                  rate === 0.8 ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                0.8×
              </button>
              <button
                type="button"
                onClick={() => setRate(1.0)}
                className={`rounded-md px-2 py-1 text-xs font-semibold ${
                  rate === 1.0 ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                1.0×
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close glossary"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search English or Vietnamese term..."
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-sky-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="thin-scroll flex gap-1.5 overflow-x-auto pb-1">
            {(['all', 'core', 'gauss', 'result', 'calc', 'model'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  cat === c
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {CAT_LABELS[c].en}
              </button>
            ))}
          </div>
          {!recSupported && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              {UI_STRINGS.speechUnsupported.en}
            </p>
          )}
          {!ipaFontOk && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Không tải được font phiên âm — hiển thị cách đọc bồi tiếng Việt.
            </p>
          )}
        </div>

        {/* Scrollable Vertical Card List */}
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
          {/* Glossary Term Cards */}
          <section className="space-y-3">
            {filtered.map((item, idx) => {
              const key = `g-${idx}-${item.term}`;
              const exOpen = !!expandedExamples[key];
              return (
                <article
                  key={key}
                  className="w-full rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-3">
                    {/* 1. English term */}
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_term.en}
                      </div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white" lang="en">
                        {item.term}
                      </div>
                    </div>

                    {/* 2. IPA */}
                    {ipaFontOk && (
                      <div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {UI_STRINGS.g_ipa.en}
                        </div>
                        <div className="ipa text-sky-700 dark:text-sky-300" lang="en">
                          {item.ipa}
                        </div>
                      </div>
                    )}

                    {/* 3. Sounds like (Vietnamese) */}
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_read.en}
                      </div>
                      <div className="italic text-slate-600 dark:text-slate-300">
                        {item.viRead}
                      </div>
                    </div>

                    {/* 4. Vietnamese meaning */}
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {UI_STRINGS.g_vi.en}
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.vi}
                      </div>
                    </div>

                    {/* 5 & 6. Listen & Read to check buttons */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {UI_STRINGS.g_listen.en}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleListen(key, item.term)}
                          disabled={!ttsSupported}
                          className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                            speakingKey === key
                              ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200'
                              : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                          }`}
                        >
                          {speakingKey === key ? (
                            <Square className="h-4 w-4 fill-current" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                          <span>{speakingKey === key ? UI_STRINGS.stop.en : UI_STRINGS.g_listen.en}</span>
                        </button>
                      </div>

                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {UI_STRINGS.g_check.en}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCheck(key, item.term)}
                          disabled={!recSupported}
                          className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                            recordingKey === key
                              ? 'border-rose-400 bg-rose-600 text-white'
                              : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {recSupported ? (
                            <Mic className="h-4 w-4" />
                          ) : (
                            <MicOff className="h-4 w-4" />
                          )}
                          <span>
                            {recordingKey === key ? 'Listening…' : UI_STRINGS.g_check.en}
                          </span>
                        </button>
                      </div>
                    </div>

                    {renderCheckFeedback(key)}

                    {/* Expandable Example */}
                    <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExamples((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-300"
                      >
                        {exOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        <span>{UI_STRINGS.g_example.en}</span>
                      </button>
                      {exOpen && (
                        <div className="mt-2 space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/70">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-slate-900 dark:text-white" lang="en">
                              {item.example}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleListen(`${key}-ex`, item.example)}
                              aria-label="Listen to example"
                              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                            >
                              {speakingKey === `${key}-ex` ? (
                                <Square className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {item.exampleVi}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                No matching terms found.
              </p>
            )}
          </section>

          {/* Reading Formulas Aloud */}
          <section className="space-y-3 pt-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Reading formulas aloud
            </h3>
            {FORMULA_READING.map((fr, idx) => {
              const key = `fr-${idx}`;
              return (
                <article
                  key={key}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="math-block-scroll">
                    <MathFormula tex={fr.tex} display={true} />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white" lang="en">
                    {fr.say}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{fr.vi}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleListen(key, fr.say)}
                      disabled={!ttsSupported}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                    >
                      {speakingKey === key ? (
                        <Square className="h-4 w-4 fill-current" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                      <span>{speakingKey === key ? 'Stop' : 'Listen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheck(key, fr.say)}
                      disabled={!recSupported}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Mic className="h-4 w-4" />
                      <span>{recordingKey === key ? 'Listening…' : 'Read to check'}</span>
                    </button>
                  </div>
                  {renderCheckFeedback(key)}
                </article>
              );
            })}
          </section>

          {/* Quick Phrases */}
          <section className="space-y-3 pt-2 pb-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Quick phrases
            </h3>
            {QUICK_PHRASES.map((qp, idx) => {
              const key = `qp-${idx}`;
              return (
                <article
                  key={key}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white" lang="en">
                    {qp.en}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{qp.vi}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleListen(key, qp.en)}
                      disabled={!ttsSupported}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                    >
                      {speakingKey === key ? (
                        <Square className="h-4 w-4 fill-current" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                      <span>{speakingKey === key ? 'Stop' : 'Listen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheck(key, qp.en)}
                      disabled={!recSupported}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Mic className="h-4 w-4" />
                      <span>{recordingKey === key ? 'Listening…' : 'Read to check'}</span>
                    </button>
                  </div>
                  {renderCheckFeedback(key)}
                </article>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
